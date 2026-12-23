---
trdd-id: X1WGXZJU
title: CI-parity preflight jscpd reports 5.40 percent duplication over the 5 percent threshold
column: complete
status: archived
created: 2026-12-20T16:41:21+0100
updated: 2026-12-20T16:43:39+0100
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
approval-datetime: 2026-12-20T16:41:21+0100
---

# CI-parity preflight jscpd reports 5.40 percent duplication over the 5 percent threshold

Found 2026-12-20: jscpd with .jscpd.json measured 5.40 percent (4310 of 79806 lines). The three launcher files bin/trddgrep.mjs, prrdgrep.mjs, specgrep.mjs and the three bash launchers are byte-identical copies by design, pinned by tests/launcher-entry.test.mjs. Measured with those six files ignored: 4.81 percent, exit 0. Decision recorded here for the owner to reverse: ignore the pinned launcher copies instead of raising the threshold, because the threshold stays 5. Acceptance: jscpd exits 0 with the threshold still 5.

## Acceptance

- [x] jscpd exits 0 with the threshold still 5: measured, preflight jscpd passed after the six pinned launcher copies were added to the ignore list; 4.81 percent in the direct run

## Approval log

- 2026-12-20T16:41:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T16:43:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. preflight alone is PARITY-CLEAN, measured; box written by me this session.
