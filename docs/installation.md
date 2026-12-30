# Install, switch or remove the plugin

## From a checkout

Use a permanent directory. For a private fork, use a Git account that can read it. Run the following from the repository root.

```sh
codex plugin marketplace add .
codex plugin add pstack-codex@pstack-hybrid
codex plugin marketplace list
codex plugin list
```

For a Git source, use [the repository commands](../README.md#install) instead of registering another checkout. Replace `main` with an existing tag or commit to pin a version. In clients without `plugin add`, use the plugin picker after registering the marketplace. See the [OpenAI package and marketplace reference](https://developers.openai.com/plugins/build/plugins).

For an offline installation, verify the release archive against its SHA256SUMS.txt, extract all entries, then follow the [offline instructions](../OFFLINE.md). Do not point the marketplace command at a plugin-only ZIP.

## Switching sources

1. Note which installation you use and keep a copy of any local edits. The local pilot used `pstack-codex@pstack-hybrid-local`. The community marketplace uses `pstack-codex@pstack-hybrid`.
2. Disable the other installation in the plugin manager. Move any duplicate standalone pstack skills to a backup outside the skill search paths. Leave unrelated skills and Superpowers in place.
3. Install Hybrid. Restart the app or CLI and open a new chat. Check that the plugin appears once and that the picker contains `poteto-mode`, `architect` and `poteto-help`.
4. Inspect the hook definition and its files. Grant trust separately in a client that supports plugin hooks. Review changes after each upgrade.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Marketplace appears but skills are missing | Check installation separately from marketplace registration. Confirm you opened a fresh session in the right profile. |
| Skills appear but routing is quiet | Check hook support, trust and the exact `session hook: off` switch in the Codex home. Try a multi-file planning question. |
| Skill descriptions are omitted | On the tested CLI, start a session with `codex -c features.omit_skill_descriptions=false` if supported. This setting affects all skills in the session. The plugin does not change it. |
| Tasks are handled twice | Check for a standalone copy, the pilot marketplace or duplicated global instructions. |
| A specialist needs an external tool | Read that skill's requirements. This plugin does not install command-line dependencies or configure service credentials. |

## Update or remove

For an unpinned Git source run `codex plugin marketplace upgrade pstack-hybrid`. Verify the installed version in the client. If needed reinstall the plugin from that source. For a local checkout, keep the registered directory and review changes before updating its contents.

To remove just this installation, run these commands only if the identifiers match your own listing.

```sh
codex plugin remove pstack-codex@pstack-hybrid
codex plugin marketplace remove pstack-hybrid
```

To roll back, register a saved checkout or a reviewed earlier Git ref and reinstall. Recheck trust. Removal leaves any user settings you changed separately in place.
