---
name: statechart
description: "Check a TLA+ model with TLC or a Lean 4 proof and draw it as Mermaid. Report shortest bug paths for TLA+, and plain-English lemma graphs, proof trees, gaps, failing steps, native code, and custom axioms for Lean 4. Use for $statechart."
---

# Statechart

Read the [Codex runtime contract](../poteto-mode/references/codex-runtime.md). This workflow remains explicit-only. Use a fresh scratch folder and copies of inputs, including local TLA+ modules/configs or the Lean package and its toolchain pin. Lean files, Lake configuration and view modules can execute code; inspect them before running and keep execution within the authorized scope. Scratch copies do not sandbox execution. Preserve existing user files.

If a required capability is unavailable, report that step blocked and label unchecked charts unverified. State the checked bounds and distinguish TLA+ model counterexamples from reproduced product bugs. Lean audit findings are proof evidence, not a substitute for a standalone build or axiom verification gate.

Draw how a TLA+ system moves between states or how a Lean 4 proof works, in the operator's words.

## Run

`scripts/statechart` runs `scripts/statechart.ts` with Node 22.18 to 22.x, Node 23.6 or later, Bun 1.1.5 or later, or Deno 2.0 or later. On native Windows, run `node --disable-warning=ExperimentalWarning <skill dir>/scripts/statechart.ts` with Node 22.18 to 22.x, or Node 23.6 or later. The first positional argument picks TLA+ or Lean 4 mode. `--out DIR` must be new or empty in both modes. Resolve scripts from this package, quote paths containing spaces, and always give `--out` a fresh scratch output directory. Do not use the retired `.mjs`, reverse, or comparison commands.

### TLA+ models

Read the [TLA+ workflow](references/tla.md) before writing or checking a spec. It covers invariants, chart views, shortest bug paths and the limits of each TLC run. Bound the model with small constants or a `CONSTRAINT`. Check `report.md` for skipped rules before claiming a pass.

Work in a scratch folder outside the repo. Run the spec with its config and a fresh output directory.

```sh
"<skill dir>/scripts/statechart" SPEC.tla [--config FILE] [--view FILE] --out DIR
```

Before running TLA+ checks, inspect and set `TLA2TOOLS` to an existing `tla2tools.jar` and `JAVA` to an available Java 11+ executable. Without these prerequisites the helper may install Java/TLC with mise; do not enter that installation path without authorization. Report missing tools as blocked, or provision them only within an already authorized installation scope. `--tactics` applies only to `.lean` files and exits 2 on `.tla` inputs.

### Lean 4 proofs

Read the [Lean 4 workflow](references/lean.md) before checking a proof. Use its view rules, output limits and exit codes to interpret the result. Preserve all trust marks and distinguish audit findings from errors that prevented the check.

Run against a `.lean` file pinned to Lean `v4.34.1`, or a standalone `.lean` file with no `lean-toolchain`.

```sh
"<skill dir>/scripts/statechart" FILE.lean THEOREM [--view FILE] [--tactics] --out DIR
```

- `THEOREM` takes a full declaration name or a unique dotted suffix in `FILE.lean`. Unsafe declarations and non-theorem definitions exit 2.
- Point `--out` at a scratch folder outside the repo so charts stay out of your checkout. Without `--out`, output goes to `<short-theorem>-proof` beside `FILE.lean`.
- `--view FILE` applies a plain-English view module to `lemmas.mmd` and `proof.mmd`.
- `--tactics` shows raw Lean tactic lines inside `proof.mmd` boxes.
- `--config` applies only to TLA+ specs and exits 2 on `.lean` inputs.
- Toolchain lookup checks `LEAN_SYSROOT`, then `lean` and `lake` on `PATH` from the package root, then a pinned `mise` `http:lean` install for `v4.34.1`. Every resolved binary must report `v4.34.1`. Any other pin or version exits 2.
- Before running, inspect an existing Lean/lake 4.34.1 toolchain and set `LEAN_SYSROOT`, or verify both binaries on `PATH`. The fallback may install via mise; use it only within an authorized installation scope. Do not change the project's toolchain pin to make a check run. Missing or unsupported tools leave the proof check blocked.
- `lake setup-file` writes `.lake/` and may create `lake-manifest.json` or resolve dependencies. Run against a scratch copy of the package, retaining relative imports, local dependencies and the original pin; keep any dependency installation within the authorized scope. Always pass a scratch `--out`; do not run this setup in the user's original checkout merely to draw a chart.
- For a real proof check, unset `STATECHART_LEAN_REPLAY` and `STATECHART_LEAN_EXTRACT_CMD`. Replay facts and custom extractors are test/diagnostic inputs, not evidence that the current file was checked by Lean.

## Show the chart

Show `chart.mmd` for TLA+, or `lemmas.mmd` first with `proof.mmd` as an optional drill-down for Lean 4, as `mermaid` code blocks.

For TLA+, the chart budget is 500 states counted by TLC on the config as written. Above 500 states, the command draws only bug paths and writes no `chart.mmd` when no rule breaks. It still checks each rule, and `report.md` gives the state count and each bug path. Shrink the model to draw the whole graph.

Render charts with Pele per [the rendering reference](references/render.md) when the operator asks for an image or a chart is too large to read as text. Do not use another renderer unless the operator asks for it.

## Hand off

Give the operator each chart, its Mermaid text, and the command to regenerate the files into a new `--out` folder.

- For TLA+, add one line per bug with the rule, the operator's sentence for that rule, and the numbered path from `report.md`. State what the model leaves out and any steps hidden by `--view`.
- For Lean 4, lead with the plain-English lemma chart `lemmas.mmd` and include `proof.mmd` as an optional drill-down. List each unproven path and the exit verdict from `report.md`, and note any supporting lemmas hidden by `--view`.

When a TLA+ model describes code, replay each bug path against the real code as a test or live repro, one step per action. If a bug does not occur, treat the model as wrong until you prove otherwise.
