---
trdd-id: X07RDUFF
title: A handoffs folder in the design folder holds every handoff
column: todo
status: tasked
created: 2026-11-18T10:40:37+0100
updated: 2026-11-18T10:40:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:40:37+0100
---

# A handoffs folder in the design folder holds every handoff

## Order

USER, 2026-11-18 (verbatim): "also add a new subfolder to the design folder: ./design/handoffs/ . All handoffs must go there. ask the mods-expert-developer agrnt to create a mod that enforce the saving of an handoff before every compacting in that folder."

This TRDD is the folder and its rule. The mod is a TRDD of its own, minted with this one.

## What the shipped text says today

`rules/trdd-design-tasks.md` step 1 names the folders of a design root: `proposals/ tasks/ archived/` plus `requirements/` and `specs/`. Its section "Does NOT apply to" sends session handoffs to `docs_dev/`. `design/requirements-drafts/` was added by TRDD-4CMN5E0B and is the precedent for a folder that holds files which are no TRDDs.

## Task

1. Name `handoffs/` in step 1 of the rule and in the reference, and replace the `docs_dev/` sentence: every handoff of a session is saved in `<design root>/handoffs/`.
2. Check with the tools, not by reading alone, that a file in `design/handoffs/` is not taken for a TRDD by `trddgrep` (board, lint, validate, index), as was checked for `design/requirements-drafts/`.
3. Open, default taken until the USER says otherwise: a handoff is a plain Markdown file with a dated name that points to the TRDDs in work by id; it copies no state out of them, because the STATE block of each TRDD is the record.

## Acceptance

- [ ] The rule and the reference name `design/handoffs/` as the one home of handoffs.
- [ ] A test shows that a Markdown file in `design/handoffs/` changes neither the board nor the lint or validate result.

## Approval log

- 2026-11-18T10:40:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
