# 小清单 · Offline todo example

[小清单.html](小清单.html) is a self-contained Chinese todo list. Download it and open it in a normal Chrome or Edge window. Add a task with Enter, toggle completion, then close and reopen the same file. The browser stores tasks locally. Export a JSON backup before changing browsers or moving the file.

The example starts empty. It includes no task exports or browser profile. It is separate from the plugin and never runs during installation.

## Rebuild and test

Run from this directory with Node.js 24. No package install is needed.

```sh
node build.mjs
node --test
```

## Try the staged workflow

1. 我想做一个本地待办清单。先比较两种实现方案，给我看计划，等我确认再动手。
2. 选单文件 HTML。先给我看界面原型，等我确认后再继续。
3. 确认原型。现在可以实施，请验证重启后恢复、删除撤销和损坏备份处理。

Use a new working directory for a fresh implementation. For repeatable routing comparisons, start with the smaller [pre-feature fixture](../../tests/routing/fixture) instead of this completed application.
