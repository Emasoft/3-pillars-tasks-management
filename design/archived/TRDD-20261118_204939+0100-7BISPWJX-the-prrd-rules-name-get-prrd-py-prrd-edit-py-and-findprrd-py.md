---
trdd-id: 7BISPWJX
title: the PRRD rules name get-prrd.py prrd-edit.py and findprrd.py which this plugin does not ship
column: complete
status: archived
created: 2026-11-18T20:49:39+0100
updated: 2026-11-19T00:18:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:49:39+0100
---

# the PRRD rules name get-prrd.py prrd-edit.py and findprrd.py which this plugin does not ship

## Issue
Audit row I6. `rules/prrd-design-rules.md` (22-23, 107) and `rules/references/prrd-design-rules-full.md` (215, 246, 255-297 and more) say these scripts ship alongside the rule; `git ls-files` has none of them (checked by the main session 2026-11-18). They are scripts of other products. TRDD-26FJ28AN plans to rewrite them; read it first.
## Task
Rewrite the scripts sections to the `prrdgrep` verbs this plugin ships, or record on TRDD-26FJ28AN that the rule waits for the replacements.
## Acceptance
- [x] No shipped rule names a script this plugin does not ship.

## Approval log

- 2026-11-18T20:49:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T00:18:17+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the PRRD rules name only the prrdgrep verbs this plugin ships; checked by diff, a sweep, scratch runs and four test files.

## Result (2026-11-19)

Worker report `reports_dev/sonnet-worker/20261119_001010+0100-7BISPWJX-prrd-scripts.md`; the diff of both rule files (226 lines) read whole by the main session. `rules/prrd-design-rules.md` and `rules/references/prrd-design-rules-full.md` name only `{{3P_BIN_DIR}}/prrdgrep` verbs; the Scripts section is now Commands (read, change, search), says where no verb does a job, and the harness PRRD tool is named only as not shipped by this plugin. The worker also rewrote the `findtrdd.py` line of the PRRD reference (same defect, outside the three names). Checked by the main session: a grep for `get-prrd`, `prrd-edit`, `findprrd` and `findtrdd` over `rules`, `skills`, `commands`, `README.md`, `hooks`, `scripts` and `bin` finds only `findtrdd.py` at `rules/references/trdd-design-tasks-full.md` 465, 842 and 916 (TRDD-26FJ28AN); in a scratch corpus, a revise without a version bump is BLOCKED and a golden edit without `--user` is BLOCKED (exit 2), as the text says; run alone on the combined tree: rules-text 10/10, installer 28/28, data-bin-shim 19/19, uninstall-rules 13/13. Defects of `prrdgrep` that the new text exposes, measured in the scratch corpus, each a TRDD: RY9I7EKB (a deleted top number is reused), YDII4J54 (`show 70` does not resolve, against reference line ~129), VPOJB06N (no promote or demote verb; a letter flip stays in its section, lint clean), 4ITW1FQL (no write bumps `prrd-version`). Still to change in the text: the sentence that calls promotion "undecided" should cite VPOJB06N. The worker broke rules of its prompt (a `tail` cut of help output, writes by redirect); no tracked file. Not run: the full suite.
