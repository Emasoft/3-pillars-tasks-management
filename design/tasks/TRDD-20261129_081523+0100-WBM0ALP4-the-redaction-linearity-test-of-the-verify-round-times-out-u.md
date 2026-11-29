---
trdd-id: WBM0ALP4
title: the redaction linearity test of the verify round times out under host load
column: backburner
status: tasked
created: 2026-11-29T08:15:23+0100
updated: 2026-11-29T08:28:58+0100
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
approval-datetime: 2026-11-29T08:15:23+0100
---

# the redaction linearity test of the verify round times out under host load

Found on 2026-11-29 in publish run 6 of 0.2.4: hooks test 'redact and refusal > the scans added in the verify round of 2026-10-31 stay linear on long input' failed with 'timed out after 140000 ms' at 148780 ms while the host load average was near 400; its sibling linearity tests took 26 to 82 s, and the same test passed in the runs before and after. A wall-clock limit that a loaded host can exceed makes publish.py stage 4 fail on load, not on a regression. Decide how to measure linearity without a fixed wall-clock limit (for example compare the time of input n and 4n in the same run).

## Approval log

- 2026-11-29T08:15:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: overlaps TRDD-YZU9HKET (single mod test files time out under machine load); same question of telling a load timeout from a real failure.
