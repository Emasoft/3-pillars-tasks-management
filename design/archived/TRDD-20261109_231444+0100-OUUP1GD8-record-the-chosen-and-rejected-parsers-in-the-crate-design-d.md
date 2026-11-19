---
trdd-id: OUUP1GD8
title: Record the chosen and rejected parsers in the crate design doc
column: complete
status: archived
created: 2026-11-09T23:14:44+0100
updated: 2026-11-19T19:56:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:44+0100
labels: [kanbangrep, kgrep-e1]
implementation-commits: [d88d77d]
---

# Record the chosen and rejected parsers in the crate design doc

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K01, eht derived: Record the chosen and rejected parsers in the crate design doc.
## Done when
- [x] Record the chosen and rejected parsers in the crate design doc

## Approval log

- 2026-11-09T23:14:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:55:57+0100 — column → dev by main-agent@3-pillars-tasks-management. docs card done by the main agent in d88d77d; box 1 met
- 2026-11-19T19:55:58+0100 — column → testing by main-agent@3-pillars-tasks-management. docs card done by the main agent in d88d77d; box 1 met
- 2026-11-19T19:55:59+0100 — column → ai_review by main-agent@3-pillars-tasks-management. docs card done by the main agent in d88d77d; box 1 met
- 2026-11-19T19:56:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box 1 met in d88d77d.

## Results (2026-11-19)

Done by the main agent in d88d77d: design/specs/kanbangrep/crate-design.md (new, status draft) has the section 'YAML frontmatter parser', with the winner saphyr-parser =0.3.3 (event stream only, shared fm layer), the C6 gate counts (real set 0/0/11, mutations 159/159), and the rejected candidates with their reasons (yaml-rust2 0.13.0 lost the tie; the subset parser failed gate 1; serde_yaml and serde_yml excluded by plan A21). Each fact was checked against TRDD-DO90L9NE and plan rule C6. The doc was written before the crate exists (TRDD-DO90L9NE expected it 'when the crate exists'): a design doc does not need the crate, and leaving the decision only on a card would block DO90L9NE's close. Known limits cite TRDD-2Y21BOFM and the new TRDD-RJEF2QTD (minted here: five hand-made divergences, one of them a wrong accept, that 2Y21BOFM does not cover). specgrep lists no spec records in this repo, so the doc is not addressable by specgrep; neither is any sibling spec.
