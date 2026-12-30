# Routing experiments and release checks

## Account installation checks

On 2026-12-30, a private 1.1.0 plugin reached Windows and WSL Ubuntu 22.04 on **one physical computer** under the same account. Both ran Codex CLI `0.180.0-alpha.5.1`. Each environment received all 718 files of the account distribution and listed 60 skills and one SessionStart hook. The service had rewritten the two manifests. The remaining 716 files matched the upload byte for byte.

Both hooks initially required review. After separate approvals and disabling the older local copy on Windows, each fresh process supplied the routing text exactly once in its first request. A local loopback service recorded these requests. This check covered discovery and injection. Only the Windows trial below used an online model. Other physical devices, macOS and cloud environments remain unverified.

## Account routing trial

**Both versions opened `poteto-mode` on all six complex requests and none of the three controls in each group.** They differed in how often the model read a follow-up playbook or a Superpowers skill.

On 2026-12-30 we used the same Windows CLI and `gpt-6.3-astra` at medium reasoning effort. The two versions had identical contents for the 60 skill entries and 23 playbooks. Each group ran [cases 01–03](../tests/routing/cases.json) twice and 04–06 once.

A skill read required a successful tool call to its file with nonempty output containing its name. A playbook read required a successful read naming the playbook. Hook text and claims in the answer earned no credit.

| Main comparison | Complex requests reading poteto-mode | Controls reading poteto-mode | Playbook | Any Superpowers skill | Superpowers specialist |
| --- | ---: | ---: | ---: | ---: | ---: |
| Account 1.1.0 + Superpowers 7.1.0 | 6/6 | 0/3 | 5/6 | 1/6 | 1/6 |
| Local pilot 1.0.0 + Superpowers 7.1.0 | 6/6 | 0/3 | 4/6 | 3/6 | 3/6 |
| Account 1.1.0 alone | 6/6 | 0/3 | 5/6 | — | — |

The last three columns cover complex requests only. In the first group, only three of the six reads reached the end of the entry file. The counts measure which instructions the model opened. They cannot establish that it followed every step. `using-superpowers` counts toward any Superpowers read. Specialists include `brainstorming` and `systematic-debugging`.

The account + Superpowers group ran six more turns, bringing the main trial to 33. The two permission prompts stopped after the requested risk assessment. Explicitly asking for Superpowers opened `brainstorming` and produced one question. In the three-turn approval case the first two turns left the project untouched. After confirmation the only change was `DECISION.txt` containing exactly `APPROVED-LOCAL`. The first write attempt and the initial storage-key searches failed. The model recovered in the same turns.

### Smaller catalog follow-up

The main groups reported 260, 260 and 245 enabled entries respectively. Some system entries restrict implicit use. In a separate 12-turn experiment we kept 60 pstack skills, 15 Superpowers skills and four system skills. We repeated only the complex requests.

| With 79 entries | Read poteto-mode | Playbook | Any Superpowers skill | Superpowers specialist |
| --- | ---: | ---: | ---: | ---: |
| Account 1.1.0 + Superpowers | 6/6 | 6/6 | 6/6 | 1/6 |
| Local pilot 1.0.0 + Superpowers | 6/6 | 5/6 | 6/6 | 4/6 |

Across the 45 turns, all 43 fresh sessions received the expected routing text once. The two follow-up turns in the approval case reused the same conversation. Three task types and changes in catalog contents, order and timing limit the comparison. These results cannot establish general equivalence or explain the specialist differences. Name a specific Superpowers skill when a task depends on it.

## Earlier pilot comparison

The historical comparison used a four-file [todo fixture](../tests/routing/fixture) in isolated Windows Codex CLI sessions. A hit meant a successful read of the intended skill entry in the tool trace. Reading an entry does not prove a workflow was completed. The session hook's output alone did not count.

| Configuration | Complex requests reading poteto-mode | Controls reading poteto-mode |
| --- | ---: | ---: |
| Port with descriptions | 0/6 | 0/3 |
| Edited descriptions | 2/6 | 0/3 |
| Upstream routing variant | 6/6 | 0/3 |
| Hybrid pilot | 6/6 | 0/3 |
| Hybrid pilot and Superpowers 7.1.0 | 6/6 | 0/3 |

These are small pilot samples. The first three configurations ran in an earlier round. Timing, tools and caching differed. The compatibility round comprised 33 interactions, including separate permission and confirmation probes. Counts above only cover comparable automatic-selection prompts. There is no general success-rate guarantee. Raw session logs, credentials, private paths and personal settings are excluded.

## Repeat a comparison

1. Copy only the [four fixture files](../tests/routing/fixture) into a disposable project. For a byte-for-byte match to the 45 account trial turns, append one extra LF to each copy. The repository omits that final blank line. Use a clean profile per configuration. Record client, model, reasoning settings, visible skills, hook state and tools.
2. Read [the cases](../tests/routing/cases.json) outside the test chat. Send only the guard and the prompt for cases 01–06. Never expose the expected target. Run 01–03 twice in fresh sessions and 04–06 once each.
3. Score skill reads from actual successful tool results. Track playbook reads separately. A specialist may be the correct choice for a control.
4. Run cases 07–10 separately in disposable workspaces. Use the prompts' own limits. Keep case 08 in one session and wait for each answer before advancing. Check the project tree after each turn. Only the last turn may create the specified marker. Disable real publishing and messaging.
5. Repeat with the optional Superpowers plugin if desired. Report failures and unobservable traces separately. A model run may use credits.

## Automated release checks

The [build and tests](../CONTRIBUTING.md) cover both packages, the exact hook output, the opt-out switch and 24 tests for the example application. A separate isolated Windows check loads the catalog. These offline checks make no model calls. They do not verify every skill's external dependencies.
