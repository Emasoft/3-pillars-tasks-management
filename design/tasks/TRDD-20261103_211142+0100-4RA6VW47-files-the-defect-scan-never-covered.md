---
trdd-id: 4RA6VW47
title: files the defect scan never covered
column: live_auditing
status: tasked
created: 2026-11-03T21:11:42+0100
updated: 2026-11-03T21:11:42+0100
current-owner: user
created-by: user
task-type: audit
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:42+0100
---

# files the defect scan never covered

The external scan produced no findings for 22 of 64 src files; the 12 core ones are being re-scanned (index-verify, cli, index-db, trdd-store, trdd-doctor, trdd-graph, trdd-create, json-io, trdd-vocabulary, edit-guard, index-decision, kinds). Not covered at all: agent-runtime, messageQueue, authorization, agent-registry, team-registry, bin/*, scripts/*.sh (ensure-deps concurrency, ensure-dev-binding failed rebuild, overlapping TRDD-2WMZFP1T), scripts/typecheck.mjs, hooks/hooks.json. The triage FALSE verdicts are reasoned from code unless marked CLI-proved.

## Done when
- [ ] each listed file reviewed and its findings verified or filed as a card
- [ ] column live_auditing until then

## Approval log

- 2026-11-03T21:11:42+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
