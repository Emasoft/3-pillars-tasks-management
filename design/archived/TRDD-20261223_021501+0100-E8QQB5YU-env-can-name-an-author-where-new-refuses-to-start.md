---
trdd-id: E8QQB5YU
title: env can name an author where new refuses to start
column: cancelled
status: archived
created: 2026-12-23T02:15:01+0100
updated: 2026-12-24T01:18:01+0100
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
approval-datetime: 2026-12-23T02:15:01+0100
---

# env can name an author where new refuses to start

Left open on TRDD-3TO6TJQT (complete since 2026-12-23): new exits 2 from a LOCAL start with no boundary (found.rule local-scope, boundary null, src/scripts/trddgrep.mjs), and env does not check this, so it could print an author there. Read from the code, not run.

## Acceptance

- [ ] env says that new would refuse from a LOCAL start with no project boundary, and why; a test holds it

## Findings

- 2026-12-24: cannot happen. Such a start needs a working folder whose path is a link, and Node gives the CLI the real path of the working folder always. Tried: from a link into .claude/local, with PWD set to the link, env reports corpus_rule=cwd and the author that new records. The refusal in trddgrep.mjs stays, since findDesignRoot takes a path from other callers.

## Approval log

- 2026-12-23T02:15:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T01:18:01+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the start it describes cannot happen; tried on 2026-12-24.
