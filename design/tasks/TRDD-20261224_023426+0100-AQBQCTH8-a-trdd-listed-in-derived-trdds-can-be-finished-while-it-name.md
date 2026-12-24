---
trdd-id: AQBQCTH8
title: a TRDD listed in derived-trdds can be finished while it names no parent
column: backburner
status: tasked
created: 2026-12-24T02:34:26+0100
updated: 2026-12-24T02:34:26+0100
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
approval-datetime: 2026-12-24T02:34:26+0100
---

# a TRDD listed in derived-trdds can be finished while it names no parent

## Problem

Seen on 2026-12-24 with the CLI of commit dc395622, on a scratch corpus. An open parent lists a child in `eht` and `derived-trdds`; the child has no `parent-trdd`. `validate` reports DERIVED-PARENT-MISMATCH on the parent. `move <child> complete` is accepted and archives the child, which can never be changed again. The error stays on the parent, and only taking the child out of both lists clears it: then the record that 3P-FLD-607 asks for is lost. The gate of TRDD-LESB9C8R looks at a child without `derived: true` only when it names its parent.

A parent that lists the child in `eht` alone, without `derived-trdds`, gives no finding at all. That is how an older header looks, so what lint says about it has to be decided with 3P-FLD-607 at hand.

## Acceptance

- [ ] a TRDD that an open parent lists in `derived-trdds` is not finished or archived while it does not name that parent, and the refusal gives the command that puts it right; held by a test that failed before
- [ ] a child that two TRDDs list, or that names another parent, gets a message that is right for that case
- [ ] what lint says about a child listed in `npt` or `eht` alone is decided from the spec and written here

## Approval log

- 2026-12-24T02:34:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
