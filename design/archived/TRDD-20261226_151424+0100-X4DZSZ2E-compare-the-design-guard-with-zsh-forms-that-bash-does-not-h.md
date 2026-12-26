---
trdd-id: X4DZSZ2E
title: compare the design guard with zsh forms that bash does not have
column: complete
status: archived
created: 2026-12-26T15:14:24+0100
updated: 2026-12-26T16:15:33+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T15:14:24+0100
implementation-commits: [14ec686e, 1c9e3700]
---

# compare the design guard with zsh forms that bash does not have

Left open by TRDD-BIZ604LV: the comparison of the guard with real shells holds no zsh repeat, no =( ) substitution, no short loops and no global aliases, because bash does not know them. The Bash tool of this machine runs zsh.

## Acceptance

- [x] the comparison tool has a list of parts for zsh alone, and ten seeds of 2,000 miss nothing and lose nothing

## Notes

- 2026-12-26: 29 forms of zsh tried one by one: two write and are not seen, a write inside a =( ) word and the redirections that join &> with ! or |; the old guard missed them too. Both are being fixed for 0.5.0. A correction to the closing note of TRDD-BIZ604LV: the second reading as zsh starts at one known difference only, a single quote inside a double-quoted expansion, and not wherever the two shells differ. A cost limit reported by the builder: 32,000 short commands in one text took 9.5 s, which the work budget does not cut, because each is cheap; the guard then ends by its own time limit and refuses.
2026-12-26, later: the two forms are read since commit 14ec686e; where bash and zsh read a redirection differently (bash takes &>! as &> and a file named !), both readings are kept. My own list of 84 hostile cases then found three more that zsh writes and the guard does not see: =( ) in an assignment, in an appending assignment, and as an element of an array. The builder has them.
2026-12-26, 16:00: the assignments and arrays are read now. 13 seeds of 2,000 (ten for zsh alone, three for both shells): 0 missed, 0 lost. Of 152 hostile commands two contrived ones are left; they have their own TRDD. Not committed yet: the scanner of the pre-commit hook asks for ten reviewed comments on character comparisons, nine of which were there before.
2026-12-26, 16:05: committed as 1c9e3700 through the scanner of the hook. The box: the comparison tool has parts for zsh alone since today, and ten seeds of 2,000 with them gave 0 missed and 0 lost, run by the main agent.

## Approval log

- 2026-12-26T15:14:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T15:37:37+0100 — column → dev by main-agent@3-pillars-tasks-management. being built for 0.5.0. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-26T16:15:33+0100 — COMPLETE by main-agent@3-pillars-tasks-management. ten zsh seeds of 2,000 and three for both shells miss nothing and lose nothing; committed as 1c9e3700. Skipped testing, ai_review (--allow-skip).
