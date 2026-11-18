---
trdd-id: QKTN9DXR
title: The mods API chapter lists the entries of a folder listing without the modification time the types have
column: backburner
status: tasked
created: 2026-11-18T14:32:27+0100
updated: 2026-11-18T17:58:50+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T14:32:27+0100
---

# The mods API chapter lists the entries of a folder listing without the modification time the types have

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 8), read by the builder and not by the main session: the API chapter "Reach files, processes, and the network" of the mods docs gives the entries of `$.fs.list` as `{ name, kind, size, isLink }`; the generated types of Claude Code 2.1.327 (`FsEntry`, index.d.ts 5870-5900) have `mtimeMs` too, a regular file's own and 0 for every other kind. Not shown by a run which one holds.

The docs belong to another project (the mods-expert-developer plugin). Nothing was changed there and nothing was sent from here.

## Task

Put the difference before the USER, who decides whether it goes to the owner of those docs. If the handoffs mod comes to use `mtimeMs` (TRDD-E5UTGA3X), a live probe shows first that a listing returns it.

## Acceptance

- [ ] The USER has the observation and the decision (route to the owner or not).

## Approval log

- 2026-11-18T14:32:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Probe result (2026-11-18)

Shown by a run (the probe recorded on TRDD-XHHL29MP, section "Probes owed after increment 3"): every file entry of `$.fs.list` carries `mtimeMs`, equal to `$.fs.stat`, and a folder entry carries 0, as the generated types say; the API chapter of the mods docs that omits it is behind. The box stays for the USER: whether this goes to the owner of those docs.
