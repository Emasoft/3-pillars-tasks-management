---
trdd-id: Z5EVXV2O
title: Validate TRDDs against Golden and Silver requirements
column: backburner
status: tasked
created: 2026-12-01T00:10:34+0100
updated: 2026-12-01T00:29:54+0100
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
approval-datetime: 2026-12-01T00:10:34+0100
relevant-rules: [14.1, 38.1, 39.1, 40.1, 55.1, 60.1]
---

# Validate TRDDs against Golden and Silver requirements

## Task
Implement `prrdgrep validate <TRDD ID or file path>` without changing bare structural `prrdgrep validate`. Compare the same complete card snapshot with separate tiers of the current governing PRRD via `llm-ext` (no MCP, PRRD G55.1). Bind both outcomes to the card, PRRD and validation policy. Check after create or edit and recheck freshness before work or routing. Keep the saved card and report validation separately; neither a flag nor an indeterminate result clears work. Flag tiers only. The author locates and reads the rules with `prrdgrep`; no per-rule or batched attribution requests. Missing or excluded evidence that could affect the result is indeterminate. Keep sensitive data out of diagnostics (PRRD G60.1). Golden or both requires a MANAGER-appointed judge. Proven Silver-only requires a CHIEF-OF-STAFF-appointed judge, with MANAGER fallback only when COS absence is confirmed. Confirmed absence of a registered guarantor or of both roles means standalone correction by the main agent. A failed lookup is not confirmed absence. In standalone handling, Silver may change for justified, pressing reasons; Golden remains owner-only. Keep live judge routing disabled until TRDD-BKF4CA49 is verified.

## Acceptance
- [ ] Compatible CLI validation for a supplied TRDD; structural no-target validation unchanged.
- [ ] Automatic post-save validation and recheck after edits.
- [ ] Independent Golden and Silver tier calibration with unavailable-evidence handling.
- [ ] Verified judge routing and standalone correction behavior.
- [ ] Convert the messages the owner designated as drafts through the verified requirements-draft workflow, not as button saves. Follow duplicate and version checks (PRRD G14.1, PRRD G38.1, PRRD G39.1, PRRD G40.1) and owner-only Golden authority. Conversion is pending TRDD-WYTB5TM5; verify both save and conversion before release.

## Approval log

- 2026-12-01T00:10:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
