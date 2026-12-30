"""Create the single-plugin upload ZIP from a verified marketplace build."""
import argparse
import hashlib
import io
import json
import re
import subprocess
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PREFIX = "plugins/pstack-codex/"
MARKET_FILES = {".agents/plugins/marketplace.json", "LICENSE", "README.md",
                "THIRD_PARTY_NOTICES.md", "tools/sources.lock.json"}


def plugin_files(archive):
    index = subprocess.check_output(
        ["git", "ls-files", "--stage", "-z", "--", PREFIX], cwd=ROOT
    ).decode("utf-8")
    modes = {}
    for row in index.rstrip("\0").split("\0"):
        metadata, name = row.split("\t", 1)
        mode, _, stage = metadata.split()
        if mode not in {"100644", "100755"} or stage != "0":
            raise ValueError(f"Unexpected Git entry {name}")
        modes[name] = int(mode, 8)

    expected = modes.keys() | MARKET_FILES
    names = archive.namelist()
    if set(names) != expected or len({name.casefold() for name in names}) != len(names):
        raise ValueError("Marketplace ZIP contains missing, duplicate or unexpected paths")
    files = {}
    for entry in archive.infolist():
        name = entry.filename
        mode = entry.external_attr >> 16
        if entry.orig_filename != name or mode != modes.get(name, 0o100644):
            raise ValueError(f"Invalid archive name or mode for {name}")
        if name in MARKET_FILES:
            continue
        source = ROOT / name
        if source.resolve() != source or not source.is_file():
            raise ValueError(f"Expected a regular file at {name}")
        data = source.read_bytes()
        if entry.file_size != len(data) or archive.read(entry) != data:
            raise ValueError(f"Marketplace ZIP differs from checkout at {name}")
        files[name.removeprefix(PREFIX)] = (data, mode)
    return files


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def build(directory):
    lock = (ROOT / "tools/sources.lock.json").read_bytes()
    pin = json.loads(lock)
    version = pin["version"]
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError("Invalid version in sources.lock.json")
    market = directory / f"pstack-hybrid-{version}.zip"
    checksums = directory / "SHA256SUMS.txt"
    data = market.read_bytes()
    expected = f"{hashlib.sha256(data).hexdigest()}  {market.name}\n"
    if checksums.is_symlink() or checksums.read_bytes() != expected.encode("ascii"):
        raise ValueError("Expected the single matching checksum from a fresh Build.ps1 run")
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        files = plugin_files(archive)
        if archive.read("tools/sources.lock.json") != lock:
            raise ValueError("Rebuild the marketplace ZIP with the current sources.lock.json")

    if ".codex-plugin/plugin.json" in files:
        raise ValueError("Review the existing compatibility manifest before generating one")
    manifest = json.loads(files["plugin.json"][0])
    skills = sorted(p.split("/")[1] for p in files if re.fullmatch(r"skills/[^/]+/SKILL\.md", p))
    if manifest["version"] != version or sorted(pin["skills"]) != skills:
        raise ValueError("Plugin version or skill list differs from sources.lock.json")
    extension = manifest["extensions"]["com.openai"]
    extension["interface"].update(
        shortDescription=f"{len(skills)} 个工程技能与可选的自动路由", category="Developer Tools"
    )
    compat = {k: v for k, v in manifest.items() if k not in {"$schema", "extensions"}}
    compat.update(extension, skills="./skills/")
    files["plugin.json"] = (encode(manifest), 0o100644)
    files[".codex-plugin/plugin.json"] = (encode(compat), 0o100644)

    output = directory / f"pstack-codex-account-{version}.zip"
    with zipfile.ZipFile(output, "x") as archive:
        for name, (contents, mode) in sorted(files.items()):
            info = zipfile.ZipInfo(name, (2000, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = mode << 16
            archive.writestr(info, contents, compress_type=zipfile.ZIP_DEFLATED)
    digest = hashlib.sha256(output.read_bytes()).hexdigest()
    with checksums.open("ab") as stream:
        stream.write(f"{digest}  {output.name}\n".encode("ascii"))
    print(f"Built {output.name} with {len(files)} files and {len(skills)} skills")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build the account plugin ZIP after Build.ps1.")
    parser.add_argument("directory", type=Path, help="Fresh Build.ps1 output directory")
    try:
        build(parser.parse_args().directory)
    except (OSError, ValueError, KeyError, zipfile.BadZipFile, subprocess.CalledProcessError) as error:
        parser.error(str(error))
