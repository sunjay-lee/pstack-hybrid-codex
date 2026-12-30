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

## Create an offline build

Stage the files you intend to package in Git. Build into a fresh directory with the following command.

```powershell
./tools/Build.ps1 -OutDir ./dist
```

The ZIP contains the repository marketplace and the plugin folder. Check the checksum in SHA256SUMS.txt. Extract into a new directory and run `./tools/Test-Catalog.ps1 -Directory <extracted-directory>` on Windows. Archive bytes can vary with the compression library.

For upstream changes follow [upstream sync](docs/upstream-sync.md). For user-facing changes update both READMEs and the changelog. Include the environment, tests and any unverified behavior in your pull request.
