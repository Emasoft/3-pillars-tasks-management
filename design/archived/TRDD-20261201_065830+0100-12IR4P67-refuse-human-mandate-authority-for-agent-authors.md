---
trdd-id: 12IR4P67
title: Refuse human mandate authority for agent authors
column: complete
status: archived
created: 2026-12-01T06:58:30+0100
updated: 2026-12-03T07:32:32+0100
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
approval-datetime: 2026-12-01T06:58:30+0100
relevant-rules: [2.1]
implementation-commits: [c20343f]
---

# Refuse human mandate authority for agent authors

## Task

Track https://github.com/Emasoft/3-pillars-tasks-management/issues/36. Card creation compares the supplied authority rank against the floor without checking that human authority and the recorded author agree. Reject contradictory attribution before minting the card. Preserve standalone use (PRRD G2.1). Do not claim that a typed author authenticates a person or add a generic write to approval fields.

## Acceptance

- [x] Creation refuses an agent author paired with either human authority spelling and leaves no new card.
- [x] Standalone creation with the default authority remains unchanged. The existing declared human author form remains supported without implying authentication.
- [x] Prove the refusal and the normal control on a fresh CLI bundle. Preserve existing approval-field write restrictions. Existing-card correction is separate from prevention.

## Approval log

- 2026-12-01T06:58:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-03T07:32:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Verification

- 2026-12-02 — Four checks passed on a fresh scratch CLI bundle from c61e673. Both incompatible authority declarations failed with exit 2 before creating a card. Default agent creation and the existing declared human form each created one expected card. This is attribution consistency, not authentication. Approval-field restrictions and release verification are not established by this probe.
2026-12-03: re-verified on the current bin/trddgrep.mjs bundle in an isolated scratch corpus: `new --title "probe refuse" --task-type bugfix --authority user` exits 2 ("refusing to create — human mandate authority is incompatible with an agent author") and creates no card; the default `new` control creates exactly one card, exit 0. Approval-field write restrictions unchanged (no generic write added).
