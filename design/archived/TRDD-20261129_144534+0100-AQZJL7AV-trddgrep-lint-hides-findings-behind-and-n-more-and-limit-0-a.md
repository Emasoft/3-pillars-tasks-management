---
trdd-id: AQZJL7AV
title: trddgrep lint hides findings behind and N more and --limit 0 and --porcelain do not show them
column: complete
status: archived
created: 2026-11-29T14:45:34+0100
updated: 2026-11-29T15:14:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T14:45:34+0100
implementation-commits: [012b994]
---

# trddgrep lint hides findings behind and N more and --limit 0 and --porcelain do not show them

GitHub issue Emasoft/3-pillars-tasks-management#35, filed 2026-11-29 by the claude-auto-allow session. trddgrep lint prints at most 6 entries under a rule and ends with "… and N more"; neither --limit 0 nor --porcelain shows the hidden entries. The reporter ran the trddgrep on PATH, which may be the older ai-maestro launcher in ~/.local/bin (ai-maestro#191), not this repo build. First step: reproduce with this repo bin/trddgrep on a scratch corpus where one rule has 8 findings; if it does not reproduce, answer the issue with that and close the card as not reproducible here. Also seen by the reporter: each card printed twice under one rule, and trddgrep --version refused.

## Approval log

- 2026-11-29T14:45:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29: reproduced with this repo bin/trddgrep (lint --rule META-MISSING --limit 0 and --porcelain both printed 6 entries and "… and 14 more"); the duplicate-looking lines were two different META-MISSING findings per card. Fixed in 012b994: --limit N caps entries per rule (0 = all; no --limit keeps 6), --porcelain prints the validate TAB rows, the header message is no longer cut, and an entry shows its own message when it differs. tests/trddgrep-lint-limit.test.mjs (new) and lint-card-id pass, 26 tests. Issue #35 answered; it is closed at the release. trddgrep --version is out of scope.
- 2026-11-29T15:14:40+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fixed in 012b994; tests pass.

## Acceptance

- [x] Reproduced with this repo bin/trddgrep on a corpus where one rule has more than 6 findings.
- [x] lint --limit 0 lists every finding, --limit N caps entries per rule, and with no --limit the cap stays 6 (012b994).
- [x] lint --porcelain prints one TAB row per finding, the rows validate prints (012b994).
- [x] tests/trddgrep-lint-limit.test.mjs and tests/lint-card-id.test.mjs pass (26 tests).
