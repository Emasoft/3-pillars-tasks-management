---
trdd-id: VPOJB06N
title: no prrdgrep verb promotes or demotes a rule and a letter flip by edit leaves the rule in its old section unflagged
column: complete
status: archived
created: 2026-11-19T00:17:41+0100
updated: 2026-11-20T00:31:42+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T00:17:41+0100
implementation-commits: [33b797a]
---

# no prrdgrep verb promotes or demotes a rule and a letter flip by edit leaves the rule in its old section unflagged

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: `edit 1.1 --expect "**S1.1**" --replace "**G1.1**" --user` exit 0 leaves G1.1 under the SILVER heading, and `lint` prints clean. Without `--user` it is BLOCKED (exit 2), as the rule wants. The base rule says each tier is one flat list in its own section, and the reference table describes promote and demote as operations; `prrdgrep help` lists no verb for them.
Also measured (main session, 2026-11-19): `list --json` on the same scratch corpus reports G1.1 with `"tier": "golden"` and line 21, under the SILVER heading.
## Task
Add a promote and a demote verb that flip the letter and move the line to the other section (USER-only), or make lint flag a rule whose letter does not match its section; test both.
## Acceptance
- [x] A promoted rule ends in the GOLDEN section, and lint flags a letter that does not match its section.

## Approval log

- 2026-11-19T00:17:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T22:26:46+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. boxes checked against the code by read-only workers verify-a and verify-b; NOT MET verdicts re-confirmed by a failing test first
- 2026-11-19T22:26:47+0100 — column → plan by main-agent@3-pillars-tasks-management. file sets split so parallel workers touch disjoint files
- 2026-11-19T22:26:47+0100 — column → dispatch by main-agent@3-pillars-tasks-management. brief docs_dev/briefs/common-worker-rules.md plus a per-card prompt
- 2026-11-19T22:26:47+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched to fast-worker on haiku at high effort in worktree w-VPOJB06N (YTMZIMXM split into A and B)
- 2026-11-20T00:31:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. promote and demote verbs and the letter-section lint landed in 33b797a; single test files pass.

## Result (2026-11-20)

33b797a adds `prrdgrep promote <number> --user` and `demote <number> --user`: one locked write flips the letter and moves the line to the end of the other tier section, at the place `add` gives a new rule of that tier. lint now flags a rule whose letter does not match the tier heading above it. Checked by the main session from the raw test logs: promote-demote 16/0, letter-section 5/0, prrd-add-edit 54/0, prrd-init 48/0, prrd-meta-block 131/0, write-verbs-parse-error 106/0; check:dist and typecheck exit 0 on the committed tree. Not run: the full suite. Known gap, own card: lint matches the exact tier heading constants and does not skip fenced code, while the insertion matches /GOLDEN/i outside fences.
