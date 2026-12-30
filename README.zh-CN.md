# Pstack Hybrid 中文说明

[English](README.md) · [技能速查](docs/skills-guide.md) · [测试记录](docs/benchmarks.md) · [安装与回退](docs/installation.md)

一个 Codex 插件，包含 60 个工程技能和可选的自动路由提示。你可以直接描述任务，也可以指定某个技能。

> 帮我给本地待办加撤销功能。先比较两种实现方案，给我看计划，等我确认后再动手。

这句话同时给出了目标、需要比较的方案数量和停下来的时机。你可以用[小清单示例](examples/todo-app)试一遍，再问「任务保存在哪个键里」观察简单问题的处理方式。

## 安装

需要 Git 和支持下列命令的 Codex 客户端。我们在 Windows 上用 Codex CLI `0.180.0-alpha.5.1` 验收。无需添加 Cursor 源、改全局 AGENTS.md 或安装 Superpowers。

```sh
codex plugin marketplace add sunjay-lee/pstack-hybrid-codex --ref main
codex plugin add pstack-codex@pstack-hybrid
```

第一行注册仓库里的插件市场，第二行安装插件。重启 Codex，打开新会话，在技能列表中查找 `pstack-codex:poteto-help`。如果已有同名插件或独立技能，先查看[切换来源](docs/installation.md#switching-sources)。

## 自动路由由你决定

安装插件后，先查看 [Hook 命令](plugins/pstack-codex/hooks/hooks.json)、[Windows 脚本](plugins/pstack-codex/hooks/session-start.ps1)、[Unix 脚本](plugins/pstack-codex/hooks/session-start.sh)和[注入的规则全文](plugins/pstack-codex/hooks/session-start-context.md)。仅在认可后通过客户端授信。Windows 版的执行策略参数仅影响本次 PowerShell 进程。未授信时也能选择单项技能。

要暂停提示，在 Codex 用户目录的 `pstack-models.md` 中单独加一行 `session hook: off`，保留其他内容，再开新会话。删除这一行即可恢复提示。技能是否被选中仍由模型判断，Hook 本身不授予任何额外权限。

## 使用与维护

- 想知道何时用哪个技能，查看[常用技能](docs/skills-guide.md)和[完整指南](plugins/pstack-codex/docs/guide/README.md)。
- 需要迁移、排错或移除，查看[安装说明](docs/installation.md)。
- 需要复测，查看[真实模型实验与限制](docs/benchmarks.md)。
- 准备参与维护，查看[贡献指南](CONTRIBUTING.md)和[上游同步流程](docs/upstream-sync.md)。

本项目是社区维护的 MIT 发行版，基于 Lauren Tan 的 pstack、mnlauaa 的 Codex 适配和 pattaraprach 的路由机制。详见[来源与版权](THIRD_PARTY_NOTICES.md)。
