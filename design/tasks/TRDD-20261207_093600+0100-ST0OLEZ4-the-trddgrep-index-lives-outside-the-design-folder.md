---
trdd-id: ST0OLEZ4
title: the trddgrep index lives outside the design folder
column: blocked
status: tasked
created: 2026-12-07T09:36:00+0100
updated: 2026-12-19T10:20:36+0100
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
approval-datetime: 2026-12-07T09:36:00+0100
npt: []
relevant-rules: [66, 81, 82, 83, 84]
blocked-by: [decision:index-location]
pre-block-column: backburner
blocker-probe: grep -c '^- USER ruling:' design/tasks/TRDD-20261207_093600+0100-ST0OLEZ4-the-trddgrep-index-lives-outside-the-design-folder.md
blocker-holds-if: not-match:^[1-9]
---

# the trddgrep index lives outside the design folder

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. A plain read writes design/.gitignore and an index file inside design/, so a subagent read writes in design/ against golden rule 66, while golden rule 84 wants every read to go through the indexer. Moving the index out of design/ satisfies both. Decision of the USER pending.

## Notes

- 2026-12-19 read src/lib/pillar/state-dir.ts (lines 1-60) and index-decision.ts (1-30): the header of state-dir.ts records a USER decision of 2026-10-24 that the index lives in a folder named design, project_scope_index_3ps.db in <project>/design, with the .gitignore line written by openIndex. Moving it out of design/ would reverse that decision, and golden rules 66 and 84 are USER-only. So this card stays with the USER and the main agent does not decide it. Facts for the choice: today a plain read can write design/.gitignore and the index file into design/ (index-decision.ts step 2). Options that satisfy both rules: an index folder inside the project but outside design/ and not a new dot folder (e.g. under reports_dev/, gitignored), or keep today's place and let rule 66 read as 'cards', not 'the cache'. Cost of moving: a v5 index file left in design/ for every existing project, and indexFileFor, index-verify and the .gitignore writer all change.

## Approval log

- 2026-12-07T09:36:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T09:44:55+0100 — column → blocked. waits for the USER decision on where the index lives (rule 84 vs rule 66).
