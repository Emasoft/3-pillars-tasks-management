---
trdd-id: M2U9S8TR
title: The rule paragraph of the TRDD reference points to numbered steps that the reference does not have
column: backburner
status: tasked
created: 2026-11-18T10:55:10+0100
updated: 2026-11-18T10:55:10+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:55:10+0100
---

# The rule paragraph of the TRDD reference points to numbered steps that the reference does not have

## Issue

Met on 2026-11-18 while reading the diff of commit c112640 (TRDD-JEYSRYVK). The new rule paragraph was copied from `rules/trdd-design-tasks.md` into `rules/references/trdd-design-tasks-full.md` (the paragraph that starts "**Rule:** the TRDD is the unit of work"). It says "an issue met while working (step 16)" and "see step 1 for the roots and their git status". The rule file has numbered steps; the reference has sections ("## Location", "## Every issue met while working becomes a TRDD") and no step numbers. The copy also dropped two statements the old paragraph of the reference made: that a TRDD is a git-tracked artifact of the project, and that tools never need to parse anything but the frontmatter to answer ordinary questions.

## Task

Point the two places at the sections of the reference, or at the steps "of the rule", and decide whether the two dropped statements are said elsewhere in the reference; put them back if not.

## Acceptance

- [ ] The paragraph of the reference names only places that exist, and the two statements are in the reference.

## Approval log

- 2026-11-18T10:55:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
