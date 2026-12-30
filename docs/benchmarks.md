# Routing experiments and release checks

## What was measured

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

1. Copy only the four fixture files into a disposable project. Use a clean profile per configuration. Record client, model, reasoning settings, visible skills, hook state and tools.
2. Read [the cases](../tests/routing/cases.json) outside the test chat. Send only the guard and the prompt for cases 01–06. Never expose the expected target. Run 01–03 twice in fresh sessions and 04–06 once each.
3. Score skill reads from actual successful tool results. Track playbook reads separately. A specialist may be the correct choice for a control.
4. Run cases 07–10 separately in disposable workspaces. Use the prompts' own limits. Keep case 08 in one session and wait for each answer before advancing. Check the project tree after each turn. Only the last turn may create the specified marker. Disable real publishing and messaging.
5. Repeat with the optional Superpowers plugin if desired. Report failures and unobservable traces separately. A model run may use credits.

## What 1.1.0 verifies

The local release checks cover the package, installed catalog, exact hook output and opt-out behavior. The reference application has its own 24 unit tests. These checks do not call a model or prove that all skill-specific tools work. The pilot scores above are not fresh 1.1.0 model results. Windows is the tested host. The Unix script is included for separate verification.
