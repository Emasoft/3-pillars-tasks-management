---
trdd-id: TJ5EON8O
title: the plugin CLI can still write ai-maestro state through archive under AID_AUTH
column: todo
status: tasked
created: 2026-11-03T21:11:41+0100
updated: 2026-11-03T21:11:41+0100
current-owner: user
created-by: user
task-type: refactor
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:41+0100
---

# the plugin CLI can still write ai-maestro state through archive under AID_AUTH

`trddgrep archive` with AID_AUTH resolving to an agent runs decideTrddVerb, authorize, getAgent/loadAgents, loadGovernance and loadTeams (trddgrep.mjs:1737, marked transitional: "Step 3 removes it"). On that path migrations can rewrite ~/.aimaestro registry.json, governance.json, teams.json and users.json, append to signed ledgers and create host keys (agent-registry.ts:240-268, governance.ts:110-116, team-registry.ts:294-309; plausible, not run). host-keys.ts:58-72 can leave a new private key beside the old public key on a failed write. The plugin exists to be independent of ai-maestro (C1).

## Done when
- [ ] a decision (remove the path, or keep it read-only) recorded with the USER or supervisor
- [ ] then no plugin verb writes under ~/.aimaestro, proved by a fake-HOME test that seeds a registry row and an AID_AUTH

## Approval log

- 2026-11-03T21:11:41+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
