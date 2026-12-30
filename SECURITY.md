# Security

Review the [hook command](plugins/pstack-codex/hooks/hooks.json) and scripts before granting trust. The Windows command passes `-ExecutionPolicy Bypass` to that PowerShell process. The Unix script uses a helper to read the optional control file. Neither hook requires network access. Skills can request tools, and optional workflows can interact with external services. Only authorize actions you intend.

Keep authentication, personal configuration and hook trust approvals in your own environment. Treat changes to startup scripts, routing guidance, manifests, CI and update tools as sensitive. Check the sources before executing scripts in a pull request.

If a security issue is suspected, disable the plugin and revoke hook trust in the client when available. Use GitHub's private vulnerability reporting option if enabled. Otherwise open a minimal issue requesting private contact. Do not post exploit details, credentials, local paths, transcripts or personal task data.
