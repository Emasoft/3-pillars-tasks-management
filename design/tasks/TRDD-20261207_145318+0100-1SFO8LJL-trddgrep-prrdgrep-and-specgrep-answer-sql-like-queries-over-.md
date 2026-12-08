---
trdd-id: 1SFO8LJL
title: trddgrep prrdgrep and specgrep answer SQL-like queries over card fields
column: backburner
status: tasked
created: 2026-12-07T14:53:18+0100
updated: 2026-12-08T15:45:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T14:53:18+0100
---

# trddgrep prrdgrep and specgrep answer SQL-like queries over card fields

Owner, 2026-12-07 (verbatim): "see? you forgot that i said to use an sql like query system for trrdgrep and the other tools. I must be able to query all TRDD from the last 48 hours that have their plan-preliminary-research done. how i'm supposed to do that in one liner if you did not implement sql like queries?" The earlier order it refers to is not recorded in this project (no card, spec or memory found by the main agent on 2026-12-07: searches for sql, query language, SELECT, query system). Example the query must answer in one line: every TRDD updated in the last 48 hours whose plan-preliminary-research-step is done. The pillar index is already SQLite (node:sqlite), a possible base; a read-only connection and a closed field list would keep a query from writing or reading outside the corpus. Design per G85.3 (an expert, or the main agent when no specialized expert exists) after Haiku research per G88.1.

## Owner orders

- 2026-12-07 (verbatim): "maybe you forgot that the trddgrep exists because those queries must be done with speed and accuracy without complex grep syntax everytime. For star, any specs defined entry of the TRDD metadata fields must be consulted directly, like: `trddgrep query -- SELECT EXISTS ( SELECT 1 FROM metadata WHERE id = 'TRDD-ABCD0001' AND "plan-preliminary-research" = 'done' );`. Or `trddgrep query -- `trddgrep <TRDD id or path> query -- SELECT EXISTS ( SELECT 1 FROM metadata WHERE plan_preliminary_research = 'done' );` . Or even: `trddgrep query -- SELECT id FROM metadata WHERE plan_preliminary_research = 'done' AND creation_time >= '2026-12-05 15:00:00' AND creation_time <= '2026-12-07 15:00:00';`. Do you understand?"
- Research report (Haiku; it is a lead, the main agent re-verifies each fact it uses in the code): reports_dev/cheap-worker/20261207_150922+0100-research-sql-index.md. Expert design draft for the checklist gate: design_dev/I6XT3XZG/20261207_150114+0100-enforcement-design.md, under review by mods-forge-agent (reviewer type chosen by the main agent pending OD4).
- 2026-12-07 (verbatim): "use a syntax that is as much as possible similar to SQL standard."
- 2026-12-07 (verbatim): "also consider that our index db is an sqlite db. while only the body keywords are stored in the index, the full frontmatter metadata should be stored as tables and it is directly queryable with SQL. so using SQL syntax makes sense (at least for the metadata)."
- 2026-12-07 (verbatim): "remember that the current grep-like syntax must remain."

## Index facts

2026-12-07, main agent, read in src/lib/pillar/index-db.ts:128-220 and a regex search of src (records_fts, insFts): the index (SCHEMA_VERSION 5) stores per card only id, column (records.col), title, priority and line, plus edges for blocked-by, npt, eht, superseded-by and parent-trdd. The table records_fts (id, title, body, path) exists but no code inserts into it (index-build.ts:208, reason given there: TRDD-7CHUK1AZ, the body was a memory wall, 2.36 GB peak RSS at 10^5 cards), so body keywords are not stored today and search walks the files. syncIndex is called only with the TRDD kind, so PRRD and SPEC records are not written to the index in production. created, updated, task-type, min-approval-requirement, the checklist fields and every other frontmatter field are not in the index. So the owner order needs a schema migration (v6) that stores every frontmatter field. UNREVIEWED PROPOSAL (main agent, valid only for the corpus-wide form, not yet reviewed under G86.3): the corpus-wide query verb could then run SQL on SQLite directly, with no translator; the per-card form and the output format are open.
## Approval log

- 2026-12-07T14:53:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
