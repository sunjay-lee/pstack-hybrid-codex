# Install the offline marketplace

Extract the whole ZIP into a permanent directory, including the hidden .agents directory.
Run these commands in that directory in a Codex CLI with plugin support.

```sh
codex plugin marketplace add .
codex plugin add pstack-codex@pstack-hybrid
```

Restart Codex and open a new chat. Review [the hook command](plugins/pstack-codex/hooks/hooks.json)
and [the routing instructions](plugins/pstack-codex/hooks/session-start-context.md)
before choosing whether to trust this hook. Never copy another user's trust settings.

Keep this folder in place. For upgrades, removal and test results, see the
[project](https://github.com/sunjay-lee/pstack-hybrid-codex).
