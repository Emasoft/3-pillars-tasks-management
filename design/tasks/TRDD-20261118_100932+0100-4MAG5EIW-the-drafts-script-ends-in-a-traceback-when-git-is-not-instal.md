---
trdd-id: 4MAG5EIW
title: The drafts script ends in a traceback when git is not installed
column: backburner
status: tasked
created: 2026-11-18T10:09:32+0100
updated: 2026-11-18T10:09:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:32+0100
---

# The drafts script ends in a traceback when git is not installed

## Issue

Met on 2026-11-18 while building increment 4 of TRDD-4CMN5E0B (commit 9827711). `default_base()` in `skills/mods-requirements-drafts-list/scripts/drafts.py` calls git with no handling of a missing binary, so without `--project` and without the `REQUIREMENTS_DRAFTS_DIR` override a machine without git gets an uncaught `FileNotFoundError` with a traceback. Read in source by the main session; not run without git. The behaviour is older than increment 4 (the old `default_project()` did the same) and the brief of increment 4 said not to change it. Neither SKILL.md of the two drafts skills lists git as a prerequisite. The mod itself saves in a project without git (it uses the session folder).

## Task

Decide between two behaviours and build one: (a) git missing means "no repository", so the working directory is the base, as the mod does; (b) one `error:` line and exit 2. Then say in both SKILL.md what holds.

## Acceptance

- [ ] A test runs the script with a PATH that holds no git and asserts the chosen behaviour; both SKILL.md say it.

## Approval log

- 2026-11-18T10:09:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
