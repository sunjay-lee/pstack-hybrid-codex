"""Compare both distribution ZIPs from a fresh build, without installing either."""
import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZipFile


def verify(dist):
    lock = json.loads((Path(__file__).resolve().parents[1] / "tools/sources.lock.json").read_bytes())
    version = lock["version"]
    marketplace = dist / f"pstack-hybrid-{version}.zip"
    account = dist / f"pstack-codex-account-{version}.zip"
    checksums = (dist / "SHA256SUMS.txt").read_text(encoding="utf-8").splitlines()
    assert checksums == [
        f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {path.name}"
        for path in (marketplace, account)
    ], "Expected one valid checksum per archive"

    prefix = "plugins/pstack-codex/"
    compat_path = ".codex-plugin/plugin.json"
    with ZipFile(marketplace) as source, ZipFile(account) as package:
        paths = [p.removeprefix(prefix) for p in source.namelist() if p.startswith(prefix)]
        assert compat_path not in paths
        assert package.namelist() == sorted([*paths, compat_path]), "Unexpected account package layout"
        assert package.getinfo(compat_path).external_attr >> 16 == 0o100644
        assert package.getinfo("hooks/session-start.sh").external_attr >> 16 == 0o100755
        for entry in package.infolist():
            path = entry.filename
            assert entry.create_system == 3, path
            if path == compat_path:
                continue
            original = source.getinfo(prefix + path)
            assert entry.external_attr >> 16 == original.external_attr >> 16, path
            if path != "plugin.json":
                assert package.read(entry) == source.read(original), path

        original = json.loads(source.read(prefix + "plugin.json"))
        manifest = json.loads(package.read("plugin.json"))
        compat = json.loads(package.read(compat_path))
        ui = manifest["extensions"]["com.openai"]["interface"]
        assert ui["category"] == "Developer Tools"
        assert ui["shortDescription"] == f"{len(lock['skills'])} 个工程技能与可选的自动路由"
        assert len(ui["shortDescription"]) <= 30
        original["extensions"]["com.openai"]["interface"].update(
            category=ui["category"], shortDescription=ui["shortDescription"]
        )
        assert manifest == original, "Only the account display metadata may change"
        assert manifest["version"] == version and manifest["name"] == "pstack-codex"
        common = {k: v for k, v in manifest.items() if k not in ("$schema", "extensions")}
        assert compat == {**common, **manifest["extensions"]["com.openai"], "skills": "./skills/"}
        assert compat["hooks"] == "./hooks/hooks.json"
        entries = {p for p in paths if p.startswith("skills/") and p.endswith("/SKILL.md") and p.count("/") == 2}
        assert entries == {f"skills/{name}/SKILL.md" for name in lock["skills"]}
        print(f"Verified both checksums, {len(paths) + 1} account files, modes and manifests.")


if __name__ == "__main__":
    if not __debug__:
        sys.exit("Run with Python assertions enabled")
    verify(Path(sys.argv[1]))
