---
trdd-id: 03LAU6AB
title: Snapshot every real frontmatter into a private fixture set in tests_dev
column: complete
status: archived
created: 2026-11-09T23:14:43+0100
updated: 2026-11-18T19:44:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:43+0100
labels: [kanbangrep, kgrep-e1]
---

# Snapshot every real frontmatter into a private fixture set in tests_dev

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K01, npt derived: Snapshot every real frontmatter into a private fixture set in tests_dev.
## Done when
- [x] Snapshot every real frontmatter into a private fixture set in tests_dev

## Approval log

- 2026-11-09T23:14:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T19:38:12+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched to a worker on 2026-11-18 (round 1 done, round 2 running)
- 2026-11-18T19:44:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fixture set built and checked on 2026-11-18 (round 2).

## Round 1 (2026-11-18)

Round 1 snapshotted 2286 card files from the 3 registry corpora into the gitignored `tests_dev/kanbangrep/real-frontmatter/` (oracle `frontmatter` gave 2286 data lines, 0 error lines; 26360 KB; every copy byte-equal to its source at copy time; the registry holds no scratch corpus). That misses the plan's 4710. The cause is the main session's brief, which named the registry as the only source. The plan's figure (rev3 line 14: 60 corpora, 4737 cards, measured 2026-11-05; 4710 is roughly those minus the 28 with no frontmatter of A8) comes from the host-wide discovery of section E4 (K31-K39: registry, `.claude.json` project keys, slug LOCAL dirs, USER roots, with the exclusions of K38 and dedupe by dev and inode). Round 2 re-runs the snapshot over that discovery, with its own before/after snapshot of the kept corpora.

## Result (2026-11-18)

Done in round 2 (worker report `reports_dev/sonnet-worker/20261118_193945+0100-03LAU6AB-real-frontmatter-round2.md`, read whole by the main session). Discovery as plan section E4: registry 3 kept; the `projects` keys of `.claude.json` (keys only, nothing else read) 49 kept, 6 excluded as worktrees, 27 deduped by device and inode; slug dirs 9 kept (the plan's K33 figure); USER roots 1 kept. 62 corpora, 5677 card files, copied byte for byte (each compared with its source at copy time, sha256 re-read against the manifest: 0 failures) into the gitignored `tests_dev/kanbangrep/real-frontmatter/`, 62084 KB, far under the 4 GB cap. The worker's own lstat snapshot of every entry in the zone dirs of the 62 corpora, before the first copy and after the last oracle run: 5863 entries, 0 differences; every oracle run exited 0. Against the plan (60 corpora, 4737 cards, 2026-11-05): +2 corpora not identified; +940 cards, of which 910 were created after 2026-11-05; the 28 cards with no frontmatter and the 1 parse error equal plan A8. Not covered: 21 trdd-ids sit on two cards each, all in 8 projects whose old slug LOCAL corpus and in-tree LOCAL corpus both still exist (own TRDD); the exclusion rules other than worktrees never fired and were not tested on synthetic paths (scratch script; the Rust discovery cards K38 and K39 own the tested version).
