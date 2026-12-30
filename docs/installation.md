# Install, switch or remove the plugin

Use a single source per environment. If you already use pstack, [switch sources](#switching-sources) before enabling another copy.

## Personal account

1. [Build the packages](../CONTRIBUTING.md#build-the-packages) or obtain a reviewed build. Check the SHA-256 of `pstack-codex-account-<version>.zip` against the matching line in `SHA256SUMS.txt`. The GitHub source ZIP and the larger marketplace ZIP have different layouts.
2. If available in your account, open **Plugins** on ChatGPT web and choose **Add ZIP file**. Select the account ZIP. Review the plugin and audience before saving your copy. Managed workspaces may restrict uploads. See [OpenAI's ZIP instructions](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt).
3. In Codex, confirm the plugin and version under the same account and workspace. Allow time for the download. Open a new session and look for `pstack-codex:poteto-help`. Repeat this check in each environment before attempting another installation.
4. For automatic routing, review [the hook and its scripts](../README.md#decide-whether-to-enable-routing). On a CLI with [hook review](https://learn.chatgpt.com/docs/hooks), open `/hooks`, check the source of the SessionStart command and decide whether to trust it. Check again when the command changes. Keep trust settings local.

The [package reference](https://developers.openai.com/plugins/build/plugins) scopes lifecycle hooks to manually installed Codex desktop plugins. A private account plugin also exposed the hook in [our tested CLI environments](benchmarks.md#account-installation-checks). Support can vary. If the hook is absent, invoke a skill by name or use the Git installation on a supported client.

## From a checkout

Use a permanent directory. For a private fork, use a Git account that can read it. Run the following from the repository root.

```sh
codex plugin marketplace add .
codex plugin add pstack-codex@pstack-hybrid
codex plugin marketplace list
codex plugin list
```

For a Git source, use [the repository commands](../README.md#install) instead of registering another checkout. Replace `main` with an existing tag or commit to pin a version. In clients without `plugin add`, use the plugin picker after registering the marketplace. See the [OpenAI package and marketplace reference](https://developers.openai.com/plugins/build/plugins).

For an offline installation, verify `pstack-hybrid-<version>.zip` against its entry in `SHA256SUMS.txt`, extract all entries, then follow the [offline instructions](../OFFLINE.md). Do not point the marketplace command at a plugin-only ZIP.

## Switching sources

1. Note which installation you use and keep a copy of any local edits. The local pilot used `pstack-codex@pstack-hybrid-local`. The community marketplace uses `pstack-codex@pstack-hybrid`. Our personal copy appeared as `pstack-codex@created-by-me-remote`. Check your own listing.
2. Disable the other installation in the plugin manager. Move any duplicate standalone pstack skills to a backup outside the skill search paths. Leave unrelated skills and Superpowers in place.
3. Install Hybrid. Restart the app or CLI and open a new chat. Check that the plugin appears once and that the picker contains `poteto-mode`, `architect` and `poteto-help`.
4. Inspect the hook definition and its files. Grant trust separately in a client that supports plugin hooks. Review changes after each upgrade.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Marketplace appears but skills are missing | Check installation separately from marketplace registration. Confirm you opened a fresh session in the right profile. |
| Skills appear but routing is quiet | Check hook support, trust and the exact `session hook: off` switch in the Codex home. Try a multi-file planning question. |
| Skill descriptions are omitted | On the tested CLI, start a session with `codex -c features.omit_skill_descriptions=false` if supported. This setting affects all skills in the session. The plugin does not change it. |
| Skills appear twice | Check whether a synced account copy and a local source are both enabled. Disable the duplicate and open a new chat. |
| A specialist needs an external tool | Read that skill's requirements. This plugin does not install command-line dependencies or configure service credentials. |

## Update or remove

**Personal copy.** A Git push leaves a manually imported copy unchanged. Open the existing plugin's details and use **Upload new version** if available. Keep its audience unchanged unless you intend to share it. To roll back, restore a previously verified package through the supported update flow or disable the account copy and use a saved local build. Use the account's plugin manager to disable or remove the copy.

**Git or checkout.** The commands below apply to the repository marketplace.

For an unpinned Git source run `codex plugin marketplace upgrade pstack-hybrid`. Verify the installed version in the client. If needed reinstall the plugin from that source. For a local checkout, keep the registered directory and review changes before updating its contents.

To remove just this installation, run these commands only if the identifiers match your own listing.

```sh
codex plugin remove pstack-codex@pstack-hybrid
codex plugin marketplace remove pstack-hybrid
```

To roll back, register a saved checkout or a reviewed earlier Git ref and reinstall. Recheck trust. Removal leaves any user settings you changed separately in place.
