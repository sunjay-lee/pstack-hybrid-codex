# How routing works

The Git repository is a marketplace containing one installable folder. Its [catalog](../.agents/plugins/marketplace.json) gives the plugin a stable selector, `pstack-codex@pstack-hybrid`. The [plugin manifest](../plugins/pstack-codex/plugin.json) declares one hook file. The 60 directories under [skills](../plugins/pstack-codex/skills) each contain a skill entry and an implicit-invocation policy.

1. Codex discovers the skills. Host preferences and client support affect how names and descriptions are presented.
2. On supported session events the client can run a trusted hook. The matcher covers startup, resume, clear and compact. The shell or PowerShell script checks the local opt-out file, then returns [a short text](../plugins/pstack-codex/hooks/session-start-context.md).
3. For each task the model decides how to proceed. The guidance favors direct answers for small requests, dedicated skills for explicit needs, and [poteto-mode](../plugins/pstack-codex/skills/poteto-mode/SKILL.md) for complex work.
4. The selected skill can direct the model to a playbook, a reviewer or a testing procedure. Host permissions, available tools, project instructions and the user's authorization still apply. The hook does not launch workflows itself.

The plugin requires no separate global routing document. Agent role descriptions are text references. The optional Benny automation examples in the package do not register a service. Superpowers is independent of this distribution.
