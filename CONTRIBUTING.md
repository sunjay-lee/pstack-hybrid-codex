# Contributing

Make changes in a dedicated branch. Keep local profiles, generated ZIPs and raw conversation traces out of the repository. Review the exact diff under the hook directory and preserve both licenses.

## Check the plugin

Run these commands from the repository root with Node.js 24. The first is static. The second executes the packaged SessionStart script against a fresh temporary home. Inspect it before running it.

```sh
node tests/validate.mjs
node tests/hooks.mjs
node --test examples/todo-app/tests/*.test.mjs
```

Use PowerShell 7.5 or later for the maintenance scripts. To check real installation on Windows, run the following with a compatible Codex CLI on PATH.

```powershell
./tools/Test-Catalog.ps1
```

This creates an isolated profile and compares the installed cache with the repository. It does not trust hooks, log in or call a model. The Windows-specific test uses CLI diagnostic commands and may require updates for different CLI versions.

## Build the packages

Use a Git checkout with the reviewed plugin files staged. Choose a fresh output directory. The first command builds the offline marketplace. The next two require Python 3.10+ with its standard library. Use `python3` if that is the name on your system.

```powershell
./tools/Build.ps1 -OutDir ./dist
python tools/build_account.py ./dist
python tests/packages.py ./dist
```

| Output | Purpose |
| --- | --- |
| `pstack-hybrid-<version>.zip` | Extract into a new directory for a local marketplace. On Windows, run `./tools/Test-Catalog.ps1 -Directory <extracted-directory>`. |
| `pstack-codex-account-<version>.zip` | Upload this single plugin through a supported account flow. Keep it zipped. |
| `SHA256SUMS.txt` | Check each archive against its own entry. Compression libraries can affect archive hashes across machines. |

The converter checks the marketplace checksum, tracked plugin paths, modes, file contents and source lock. It adjusts two display fields in `plugin.json` and generates `.codex-plugin/plugin.json` for compatibility. The test compares the two archives, including the executable bits and every other plugin file.

The manual **Build plugin packages** workflow produces the same set in the `pstack-packages` artifact. Unpack the outer artifact before choosing an inner ZIP. Build from the repository every time. Downloaded account copies can contain personal author details and email addresses.

For upstream changes follow [upstream sync](docs/upstream-sync.md). For user-facing changes update both READMEs and the changelog. Include the environment, tests and any unverified behavior in your pull request.
