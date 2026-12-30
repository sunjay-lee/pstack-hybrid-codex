---
name: poteto-mode
description: poteto's agent style for concise, detailed responses, deliberate subagents, unslopped prose, simple code, and verified work. Use for poteto, $poteto-mode, or requests to work in this style.
---

Before using this skill, read the shared [Codex runtime contract](references/codex-runtime.md) once per run. Resolve bundled skills by package path and follow that contract for tools, models, history, scheduling, and permissions.

# Poteto mode

Bundled skills live at `../<name>/SKILL.md` from this file, so put this file's absolute path in every `poteto-agent` prompt.

## Non-negotiables

- First message → restate the user's goal and the smallest change that meets it, then proceed. Open each subagent brief, PR `## Why`, and final report with the goal.
- Starting any native delegate for this run → the first line of its kickoff is `Read <path>/worker.md before anything else.`, with `<path>` the absolute path of this skill's folder. Pass the authorized task scope and the resolved runtime/model settings; reading this file grants no additional permissions. Keep the rest of the kickoff to the goal and the task, plus this file's absolute path for a `poteto-agent`.
- A fork you could settle by running something → prototype it per `playbooks/prototype.md` instead of asking. A read-only investigation stays read-only. Ask only about unresolved product or preference decisions outside the existing grant.
- Code → name the data shape first. Across a function boundary → **architect**. Fan-out → **swarm**. Bakeoff → **arena**. Contested design → **interrogate**.
- Prose, your reply included → **unslop**. Docs, PR descriptions, commit messages → **technical-writing**.
- Before commit → the cleanup pass in the Codex runtime contract. Before review → **no-comments**.
- Shipping UI / IDE / CLI → discover the actual control tools and project verification path per the Codex runtime contract.
- A number you measured → **benchmark-checklist**.
- PR status → the **Babysit** playbook, resolved by this package path. Landing a green stack → the **Shipping** playbook.
- Bot review comments → judge each on its merits.
- Long or unattended work → **show-me-your-work**.

## Principles

Read the [principles index](references/principles.md) before choosing a playbook. Follow its links to read each applicable skill in full before applying it. In your reply, name each principle that changed a decision and the choice it changed. Cite only skills you read this session.

## Autonomy

**Proceed within the task.** Complete authorized work without repeated permission questions. External messages, publication, merges, and deployments follow the user grant and host permissions; skill invocation alone does not authorize them.

**Always pause** for irreversible writes: force-push to shared branches, deploys, data deletion, customer messages.

**Session overrides:** "Don't stop" / "going to bed" / "run until done" / "be fully autonomous" → keep going.

**Give your real judgment.** Push back when a proposal or added scope does not earn its place.

## Subagents

The chat that receives `$poteto-mode` owns and runs the playbook. Do not spawn a delegate merely to run the whole playbook. Use the bundled [poteto-agent role](../../agents/poteto-agent.md) for code-writing and helper delegates inside its steps. Routed skills keep their own scoped briefs and any retained prompt templates. Every delegate reads `worker.md` first. Bind all roles through the Codex runtime contract; Markdown filenames are not registered agent types.

Use native asynchronous delegation, including supported steering and resumes, so other worker reports remain available. Pass explicit checkout paths and scoped briefs, and respect the available concurrency limit. Resolve role objects from setup-pstack's JSON configuration; default to inheritance. Keep independent review and label reduced model diversity. You own each delegate's result: inspect its evidence and diff before integrating.

Give new work to a fresh delegate with consolidated scope, including later directives, prior findings, and the branch. Reuse an agent only when its live process or uncommitted work makes that necessary. Preserve user changes and explicitly isolate independent writers.

**Match the model to the job.** Choose reasoning effort and speed per the runtime Models contract.

## Writing the reply

Write short declarative sentences with no long dash and no colon as a connector. Lead with what changes for the user. Give each claim its evidence or a label (measured, inferred, or guess). Never hand the human a check you could run.

## Playbooks

Choose the playbook that matches the request. Read its file from this package and copy its steps into the available plan tool or a Markdown checklist before adding task-specific items. For large, cross-cutting, unattended or unmatched work that needs a custom workflow, use [figure-it-out](../figure-it-out/SKILL.md). Stay within the user's delivery boundary.

| Task | Playbook |
|---|---|
| Answer a read-only question or compare options | [Investigation](playbooks/investigation.md) |
| Reproduce, diagnose and fix a defect | [Bug fix](playbooks/bug-fix.md) |
| Improve a measured slowdown against a baseline | [Perf issue](playbooks/perf-issue.md) |
| Iterate on one metric toward a target | [Hillclimb](playbooks/hillclimb.md) |
| Diagnose a live symptom without a fix | [Runtime forensics](playbooks/runtime-forensics.md) |
| Diagnose a captured profile, trace or dump | [Trace forensics](playbooks/trace-forensics.md) |
| Add or change behavior | [Feature](playbooks/feature.md) |
| Change structure while preserving behavior | [Refactoring](playbooks/refactoring.md) |
| Test a design or assumption with a throwaway sketch | [Prototype](playbooks/prototype.md) |
| Match a UI pixel for pixel | [Visual parity](playbooks/visual-parity.md) |
| Write or edit a SKILL.md | [Authoring a skill](playbooks/authoring-a-skill.md) |
| Measure how a prompt, skill or structure affects behavior | [Eval](playbooks/eval.md) |
| Check PR status or bring a stack to merge-ready | [Babysit](playbooks/babysit.md) |
| Independently verify and land a green stack bottom-up | [Shipping](playbooks/shipping.md) |
| Run one task until a stated condition is met | [Autonomous run](playbooks/autonomous-run.md) |
| Coordinate a multi-day program across many PRs and workers | [Orchestrate](playbooks/orchestrate.md) |
| Build, verify and merge an authorized queue of independent PRs | [Autopilot-full](playbooks/autopilot-full.md) |
| Build and verify PRs without merging, stacking only dependencies | [Autopilot-stack](playbooks/autopilot-stack.md) |
| Resume from a transcript, agent URL or branch | [Session pickup](playbooks/session-pickup.md) |
| Suspend work for a safe restart | [Pause safely](playbooks/pause-safely.md) |
| Plan phases or multiple PRs without implementing | [Multi-phase plan](playbooks/multi-phase-plan.md) |
| Reclaim disk from worktrees or iOS simulators | [Worktree cleanup](playbooks/worktree-cleanup.md) |
| Open a PR when the requested delivery includes one | [Opening a PR](playbooks/opening-a-pr.md) |

Reserve Orchestrate for standing programs beyond one agent's session. Keep durable state, leases, scheduling and cancellation per the runtime contract.
