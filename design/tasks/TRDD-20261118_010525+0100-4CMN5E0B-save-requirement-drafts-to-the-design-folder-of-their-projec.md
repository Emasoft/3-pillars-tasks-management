---
trdd-id: 4CMN5E0B
title: Save requirement drafts to the design folder of their project
column: design
status: tasked
created: 2026-11-18T01:05:25+0100
updated: 2026-11-18T05:11:07+0100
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
blocked-by: []
pre-block-column: 
derived: true
derived-kind: npt
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-SODNXZNY-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
---

# Save requirement drafts to the design folder of their project

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 2 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. UNBLOCKED on 2026-11-18: step 1 (the port, TRDD-SODNXZNY) is built and committed as 0d8bcc0, and this step changes that committed code; it needs no live load to be designed, built and tested with single test files. The wiring of the port waits for the USER and holds only a live run. NEXT ACTION: the design consult with the mods-expert-developer agent on the design questions below (see the section "Notes for the design consult (2026-11-18)" at the end of this card), then the build.

## Task

Change where the ported requirements-drafts mod saves a draft: from `~/.claude/requirements-drafts/` to `<project>/design/requirements-drafts/`. The list skill, the search skill and the duplicate check of the mod read from the new folder.

USER order (2026-11-18, quoted whole in TRDD-N1WOZXB3): "so it will always save the requirements into the design folder as requirements drafts", and "saved into the design/requirements-drafts/ folder."

## Design questions (answered before any file is written)

1. How the project root is found (the draft already records `project-root` and `repo`), and what happens in a session with no project root. Proposed, not taken: the draft is refused with a message that names the reason; nothing is written to the old folder.
2. A project without a `design/` folder: the folder is created on the first save. A project that is not a git repository: the same.
3. A draft found only in the old folder: it is not read by the ported mod. Moving the old drafts is step 7.
4. (added 2026-11-18, deferred here by question 4 of TRDD-SODNXZNY) What becomes of `drafts.py`, its two skills and the `REQUIREMENTS_DRAFTS_DIR` override, once the machine-wide folder that the project filter of `drafts.py` exists for is gone.
PROBE (2026-11-18, by the main session, before any design): draft files under `design/requirements-drafts/` are not picked up by this plugin's tools. Two throwaway corpora, equal but for that folder (two drafts in the format of `renderDraft`, one whose text held a `trdd-id:` line, a `column:` line, a rule line with a block and a GOLDEN heading), each with one card and one PRRD. The output of each run was the same on both: the bundles of this plugin, without the index: `trddgrep` validate, lint, board, two searches; `prrdgrep` list, lint, one search; with the index, under a throwaway home: `trddgrep` validate, lint, board, next, roots, one search, index-verify; the tools on PATH (another implementation), without the index: `trddgrep` validate, lint, one search; `prrdgrep` list, lint. NOT PROBED: `specgrep` on a corpus that holds a spec document (this repository has none to copy; every run reported no records), the tools on PATH with the index, the detectors of the janitor.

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
- 2026-11-18T05:11:07+0100 — column → design. step 1 (TRDD-SODNXZNY) is built and committed as 0d8bcc0; this step changes that committed code and needs no live load; the wiring of the port waits for the USER and holds only a live run Cleared blocked-by (--clear-blocker override).

## Notes for the design consult (2026-11-18)

* THE CONSULT AGENT AND THE PLUGIN RELOAD (2026-11-18): the design of this step continues the consult with the mods-expert-developer agent that answered the converter contract (recorded on TRDD-4JWNJQEE, the line "CONVERTER CONTRACT CONSULT"); in the session that ran it the agent could be continued with its context when this line was written; that was not tried again after that session's context was compacted. The janitor asked twice in that session for a plugin reload (the update of llm-externalizer to 14.7.0) and the main session deferred it both times. Reason: the janitor's own reload skill says, with a measurement of 2026-08-29, that a reload can drop the agents of plugins it did not rescan from the session's registry, and the mods-expert-developer agent is needed for this step. That loss was not measured in this session. Consequence, true on 2026-11-18 and stale after the next reload or restart of that session: its `llm-ext` on PATH is the older version, and the released 14.7.0 is called by its absolute path in the plugin cache. The reload is run once the consult of this step has returned.
