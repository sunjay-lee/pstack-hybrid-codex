# Changelog

## Unreleased

- Build a single-plugin ZIP for personal import alongside the offline marketplace. CI compares the two packages, including hook permissions and both manifests.
- Document switching sources, reviewing hook trust and updating a manually imported copy.
- Record the 1.1.0 account checks on Windows and WSL Ubuntu and the Windows model comparison with the 1.0.0 pilot and Superpowers. The installed skills and hook are unchanged.

## 1.1.0

- Ship a Git marketplace named `pstack-hybrid` with a single `pstack-codex` plugin.
- Retain all 60 skill entries, implicit selection policies and the pilot SessionStart scripts.
- Include a source lock, reproducible import, offline packaging and isolated Windows catalog checks.
- Add English and Chinese instructions, a small routing fixture and a separate offline todo example.
- Exclude pilot migration records, original artwork, diagnostic logs and duplicate installation instructions.

## 1.0.0

Local pilot using the `pstack-hybrid-local` marketplace. See [switching sources](docs/installation.md#switching-sources) before enabling the new build.
