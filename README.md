# Pstack Hybrid for Codex

[中文说明](README.zh-CN.md) · [Choose a skill](docs/skills-guide.md) · [Routing evidence](docs/benchmarks.md) · [Offline install](docs/installation.md)

**60 engineering skills in one Codex plugin.** Describe the task in your own words. A short, optional session hook helps Codex decide when to invoke a specialist, use a multi-step workflow or answer directly.

> Compare two ways to add undo across multiple lists. Show me the trade-offs and a plan. Wait for my approval before editing any files.

Try that prompt on the [todo example](examples/todo-app). For a control, ask which key stores the tasks. The model makes the selection. A routing hint cannot guarantee a specific skill or grant new permissions.

## Install

Choose **one source**. Both packages contain the same 60 skills and optional hook. Neither requires a Cursor marketplace, global routing rules or Superpowers.

**Personal account.** If your account supports plugin uploads, [import the single-plugin ZIP](docs/installation.md#personal-account). Check for the plugin in your other Codex environments before installing anything there. Review hook trust in each environment. Git pushes do not update a manually imported copy.

**Git marketplace.** Use Git and a Codex CLI that supports these commands.

```sh
codex plugin marketplace add sunjay-lee/pstack-hybrid-codex --ref main
codex plugin add pstack-codex@pstack-hybrid
```

Restart Codex and start a new chat. Look for `pstack-codex:poteto-help` in the skill picker. If a previous `pstack-codex` installation is active, [avoid duplicate skills](docs/installation.md#switching-sources) before enabling this one.

## Decide whether to enable routing

Review [the command](plugins/pstack-codex/hooks/hooks.json), [Windows](plugins/pstack-codex/hooks/session-start.ps1) or [Unix](plugins/pstack-codex/hooks/session-start.sh) script, and [the exact text](plugins/pstack-codex/hooks/session-start-context.md). Trust the hook in your client only if you accept it. Windows runs PowerShell with a process-scoped execution policy override. The hook reads an optional local switch and returns text to Codex.

Individual skills remain available without hook approval. To pause routing, add the exact line `session hook: off` to `$CODEX_HOME/pstack-models.md` (default `~/.codex/pstack-models.md`) and open a fresh session. Preserve existing settings.

## What's included

| Topic | Where to look |
| --- | --- |
| How the plugin works | [Architecture](docs/architecture.md) and [skill guide](plugins/pstack-codex/docs/guide/README.md) |
| Troubleshooting, rollback and removal | [Installation guide](docs/installation.md) |
| Account sync, model comparisons and Superpowers | [Validation and limits](docs/benchmarks.md) |
| Build, test and update | [Contributing](CONTRIBUTING.md) and [upstream updates](docs/upstream-sync.md) |
| Permissions and reporting | [Security](SECURITY.md) |

The marketplace ships only the plugin directory. Tests, the sample application and build tools are repository resources. The optional automation examples need separate setup. Some skills depend on tools and service accounts you provide.

## Credits

This community distribution combines Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack), the [Codex port](https://github.com/mnlauaa/Pstack-Codex) and [session routing](https://github.com/pattaraprach/pstack). See [third-party notices](THIRD_PARTY_NOTICES.md) and [MIT license](LICENSE).
