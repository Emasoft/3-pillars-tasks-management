---
trdd-id: QTCBXUSS
title: js-yaml turns a mapping key that resolves to a date into host timezone text which a Rust parser cannot reproduce
column: superseded
status: archived
created: 2026-11-18T20:07:57+0100
updated: 2026-12-25T12:37:12+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:07:57+0100
superseded-by: [0L8OPJFX]
---

# js-yaml turns a mapping key that resolves to a date into host timezone text which a Rust parser cannot reproduce

## Issue
When a mapping key is a plain scalar that resolves to a timestamp, js-yaml keeps it as a Date and uses `String(key)`, which is the host timezone's long date text (`node_modules/js-yaml/lib/js-yaml/loader.js` 318-378, as read by the K01 stage 1 worker, 2026-11-18). That text depends on the machine's timezone, so the Rust parse layer cannot match it byte for byte. The K01 probes write the key as an ISO string instead. 0 such keys in the 5677 real files.
## Task
Decide: refuse such a key, keep the ISO form and document the difference, or reproduce the host text. Record the decision and the reason; the kanbangrep parse layer (plan E3) follows it.
## Acceptance
- [ ] The decision is recorded here and the parse layer has a test for a date-valued mapping key.

## Approval log

- 2026-11-18T20:07:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:37:12+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
