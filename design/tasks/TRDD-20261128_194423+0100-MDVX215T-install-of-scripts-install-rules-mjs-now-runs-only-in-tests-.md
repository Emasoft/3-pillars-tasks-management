---
trdd-id: MDVX215T
title: install() of scripts/install-rules.mjs now runs only in tests and can be removed with what only it uses
column: backburner
status: tasked
created: 2026-11-28T19:44:23+0100
updated: 2026-11-28T19:44:23+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-28T19:44:23+0100
---

# install() of scripts/install-rules.mjs now runs only in tests and can be removed with what only it uses

Found 2026-11-28 closing TRDD-ZIJRB96K (48d6295). After the program entry was removed, nothing outside tests/ calls install(), report() or acquireLock() of scripts/install-rules.mjs; scripts/uninstall-rules.mjs imports eight other functions, and tests/plugin-setup-config.test.mjs compares the mod's shim and rule texts with this module's. Decide: remove install() and every function only it uses, and rewrite the tests that use install() as setup (installer, uninstall-rules, data-bin-shim) to build their fixtures from the remaining exported functions, or keep install() as the reference the mod is checked against and say so in its header.

## Approval log

- 2026-11-28T19:44:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
