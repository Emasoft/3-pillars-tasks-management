---
trdd-id: XZ9YG6EU
title: about 150 exports are dead in the bundle
column: todo
status: tasked
created: 2026-11-03T21:11:42+0100
updated: 2026-11-03T21:11:42+0100
current-owner: user
created-by: user
task-type: refactor
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:42+0100
---

# about 150 exports are dead in the bundle

About 142 exports in the vendored ai-maestro libraries and about 12 in the pillar core (freshness isFresh, index-db validateStructural, index-open danglingTrddRefs, kinds PILLAR_KINDS, sqlite-loader _setSqliteLoaderForTesting, trdd-store defaultDesignDir and searchTrdds, trdd-graph migrationBacklog, trdd-verb-decision trddActorIdentity, three json-io test seams); argon2.ts adds 0 bytes to every bundle. Method was a name grep, which misses re-exports and dynamic access: a lead only.

## Done when
- [ ] each removal verified with tldr references and a build plus test run
- [ ] removed in its own commit before any refactor of the file (CLAUDE.md)
- [ ] B8 decided first for the vendored libraries

## Approval log

- 2026-11-03T21:11:42+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
