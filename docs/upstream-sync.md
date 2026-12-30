# Review upstream changes

The Git checkout contains the installable runtime under `plugins/pstack-codex`. The [lock file](../tools/sources.lock.json) pins the Codex port (A), the underlying Cursor revision and the routing overlay (B). Keep vendor archives outside Git. The application never fetches these sources at session start.

## Reproduce the current tree

Use PowerShell 7.5+ at the repository root. Choose fresh destinations. Fetch retrieves public, pinned sources. Import works offline and checks source hashes, supported paths, skill policies and the hook command.

```powershell
./tools/Updates.ps1 -Action Fetch -Directory ./.upstream
./tools/Import.ps1 -VendorDir ./.upstream -Destination ./.candidate/current
git diff --no-index -- plugins/pstack-codex .candidate/current
```

No diff is expected for the current release. Investigate any change. A changed archive hash needs manual review even if the commit ID is unchanged. Hashes check integrity against the reviewed lock and do not authenticate authors.

## Stage an update

Run `./tools/Updates.ps1 -Action Check` to read the latest public references. Review each upstream comparison. Select a full, lowercase, 40-character commit for one source or both. This example changes source A.

```powershell
$sha = Read-Host 'Reviewed commit for source A'
$version = Read-Host 'Next version in X.Y.Z format'
./tools/Updates.ps1 -Action Stage -VendorDir ./.upstream -ACommit $sha -NextVersion $version -Directory ./.candidate/next
```

Use `-BCommit` for the overlay. Omitting both commit flags stages the same inputs and a new version for an offline rehearsal. The candidate contains a proposed lock, a review report and the source inputs. Nothing is installed or approved automatically.

1. Inspect `review.json`, license changes, executable bits, new tools, skill removals, instruction precedence and every change to scripts or hooks. Review the full B comparison too. Only six files are tracked for that overlay.
2. After reviewing the proposed inputs, generate a separate candidate with the command below. Compare it against the tracked plugin. Resolve any unexpected change before accepting the lock.

```powershell
./tools/Import.ps1 -VendorDir ./.candidate/next/vendor -LockFile ./.candidate/next/sources.proposed.json -Destination ./.candidate/plugin
git diff --no-index -- plugins/pstack-codex .candidate/plugin
```

3. On a working branch, apply the reviewed tree under `plugins/pstack-codex` and save the reviewed lock as `tools/sources.lock.json`. Account for removed files. Keep the executable bit on shell scripts. Update the source notices, version and release notes together.
4. Run the [local checks](../CONTRIBUTING.md) and the isolated installation. If routing changed, repeat the [model trials](benchmarks.md) before making new performance claims.
5. [Build and compare both packages](../CONTRIBUTING.md#build-the-packages). When publishing a release, tag the reviewed commit and attach both ZIPs and `SHA256SUMS.txt`. Use the repository build for distribution. Keep private account exports out of the release.
6. Update a manually uploaded account copy separately through its existing plugin entry. Check the version, audience, skill count and hook status in a new session. For rollback, keep the last verified ZIP or Git ref and follow the [installation guide](installation.md#update-or-remove).
