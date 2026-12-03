---
trdd-id: L75NW63W
title: the help and error messages of the three tools tell the reader to run a bare trddgrep, prrdgrep or specgrep
column: complete
status: archived
created: 2026-11-19T00:11:17+0100
updated: 2026-12-03T14:02:50+0100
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
approval-datetime: 2026-11-19T00:11:17+0100
implementation-commits: [703d859]
---

# the help and error messages of the three tools tell the reader to run a bare trddgrep, prrdgrep or specgrep

## Issue
Audit row I5 (`reports_dev/sonnet-worker/20261118_204119+0100-selfcontained-audit.md`): the output text of the bundles names the tool bare, as in "run `trddgrep ...`". The audit counted 82 hits in `dist/trddgrep.mjs`, 10 in `dist/prrdgrep.mjs` and 10 in `dist/specgrep.mjs`; a recount by the main session on 2026-11-19 with the pattern `(^|[^/A-Za-z_-])<tool> [a-z-]` counted 69, 5 and 1 lines. Neither count is classified into commands the reader is told to run and prose naming the tool. On a host where another product launcher of the same name comes first on PATH (TRDD-0NOVKVWW), a reader who follows such a message runs the other tool. TRDD-N7IYLXR1 fixed the same fault in the installed rules only.
## Task
Classify the hits. For every message that tells the reader to run a tool, print a form that runs this plugin copy (for example the path of the launcher actually running, or the `<DATA>/bin` shim), and pin it with a test.
## Acceptance
- [x] No help or error message of the three tools tells the reader to run a bare tool name that PATH may resolve to another copy.

## Approval log

- 2026-11-19T00:11:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:10:07+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. research dispatched (fast-worker haiku medium): shim text, how the bundle can name its own launcher, existing helpers, and a RUN/PROSE/COMMENT label per hit; design follows from it
- 2026-12-03T14:02:50+0100 — COMPLETE by main-agent@3-pillars-tasks-management. messages now name the running launcher; verified in 703d859.

## Notes

2026-12-03: RUN/PROSE classification of the 40 ${tool} sites in src/lib/pillar/cli.ts (line numbers at fdb03e3, before the fix). RUN: 575, 605, 612, 669, 692, 707, 794, 801, 803, 814, 942, 985, 1082, 1088, 1110, 1239, 1264, 1631, 1633, 1675. PROSE: 420, 428, 469, 472, 549, 640, 668, 703, 718, 721, 770, 773, 793, 937, 1041, 1048, 1051, 1122, 1128, 1229. 605 is RUN through its continuation at 606-607; 707 is RUN through the bare literal prrdgrep. Also RUN-shaped: the fix path of src/scripts/trddgrep.mjs and unparsedCardRefusal/unparsedRepairHint in src/lib/trdd-store.ts (~243-311).
2026-12-03: fixed in 703d859. Verification read by the main session: per-site table covers every RUN site (cli.ts 20 listed sites + 304/1441/1442/1515 prrdgrep literals + printHelp rows, trddgrep.mjs, trdd-store.ts); self-naming-messages 3/3, positional-args 34/34, typecheck 0 baseline errors, check:bundles up to date. Two failures are pre-existing at HEAD (reproduced in a detached worktree at 11c0dcc): prrd-add-edit 'a refused write and a no-op write bump nothing', rules-text 'no command ... runs a bare tool' (rules/trdd-design-tasks.md:85, a rules-text card).
