---
trdd-id: SN2U1GIM
title: json-io writes through a predictable pid-stamped temp name
column: backburner
status: tasked
created: 2026-11-09T12:16:39+0100
updated: 2026-11-20T01:46:33+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T12:16:39+0100
---

# json-io writes through a predictable pid-stamped temp name

## Problem

The four write sites in src/lib/json-io.ts name their temp `${path}.tmp.${process.pid}.${++_atomicWriteCounter}` — a PREDICTABLE name — and each is opened with a plain write (`fsyncWrite` / `writeFile`), which truncates. This is the defect class TRDD-UJHD36GF fixed in src/lib/pillar/edit.ts: two writers that reach the same temp path silently truncate each other's in-flight bytes, and one of them renames the torn or foreign content onto the target.

Sites: :510 (`saveJsonSafe`), :577 (`restoreRawSnapshot`), :622 (a third), and :315, where `keepBackup` writes `${backup}.tmp` before renaming it to the backup name.

WHY this is its own card and not the same fix: the module has a DIFFERENT contract. Every one of these writes runs under `withJsonLock`, which serialises PARTICIPATING writers and cannot serialise non-participating ones (the `claude` CLI). So the collision is narrower than in edit.ts — but the consequence is identical, and the comments' atomicity claim is true of the rename only, not of the temp. The counter is module-level, so two writers in ONE process never collide; the hazard is cross-process.

## Done when

- [ ] each of the four sites uses a random temp name opened exclusively (`wx`), with an EEXIST-only retry
- [ ] the catch path unlinks only a temp the call itself created
- [ ] a contract test proves a foreign file planted at the legacy predictable name survives a write untouched, and goes RED against the pre-repair code
- [ ] `keepBackup`'s `${backup}.tmp` is covered too, or the card states why its name may stay predictable
- [ ] npm test and npm run typecheck are unchanged from the current baseline (588/588, 27 typecheck diagnostics)

## Approval log


- 2026-11-09T12:16:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-20 main agent: two of the four sites are gone. 87d2f35 (TRDD-XZ9YG6EU) removed saveJsonSafe (:510) and restoreRawSnapshot (:577), which had no caller. The sites left are the updateJson temp write and the keepBackup temp; line numbers moved, re-read src/lib/json-io.ts before the fix.
