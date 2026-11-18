---
trdd-id: 4CMN5E0B
title: Save requirement drafts to the design folder of their project
column: blocked
status: tasked
created: 2026-11-18T01:05:25+0100
updated: 2026-11-18T01:06:59+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:25+0100
parent-trdd: N1WOZXB3
blocked-by: [SODNXZNY]
pre-block-column: design
derived: true
derived-kind: npt
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-SODNXZNY-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
---

# Save requirement drafts to the design folder of their project

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 2 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. It waits for step 1 (the port of the mod into this plugin).

## Task

Change where the ported requirements-drafts mod saves a draft: from `~/.claude/requirements-drafts/` to `<project>/design/requirements-drafts/`. The list skill, the search skill and the duplicate check of the mod read from the new folder.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "so it will always save the requirements into the design folder as requirements drafts", and "saved into the design/requirements-drafts/ folder."

## Design questions (answered before any file is written)

1. How the project root is found (the draft already records `project-root` and `repo`), and what happens in a session with no project root. Proposed, not taken: the draft is refused with a message that names the reason; nothing is written to the old folder.
2. A project without a `design/` folder: the folder is created on the first save. A project that is not a git repository: the same.
3. A draft found only in the old folder: it is not read by the ported mod. Moving the old drafts is step 7.

## Constraints

- The folder is git-tracked and is pushed with the repository. The mod redacts secret shapes; it does not redact paths, names or email addresses. A draft is never staged or committed by the mod. The first save in a project says so to the user once.
- A draft file that already exists is never overwritten.
- Every function keeps its on/off switch, and the debug log stays redacted of secrets. No MCP server.
- A test writes only to a temporary folder. Tests are run as single files.

## Acceptance

- [ ] The design questions are answered in this card.
- [ ] A saved draft lands in `design/requirements-drafts/` of the project the message was sent in, and nowhere else.
- [ ] The list skill, the search skill and the duplicate check read the new folder.
- [ ] Nothing is staged or committed by a save.
- [ ] The tests of the changed behaviour pass, run as single files.
- [ ] Type-check and lint of this repository report no new finding.

## Approval log

- 2026-11-18T01:05:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:28+0100 — column → blocked. waits for step 1, the port of the mod (TRDD-SODNXZNY)
