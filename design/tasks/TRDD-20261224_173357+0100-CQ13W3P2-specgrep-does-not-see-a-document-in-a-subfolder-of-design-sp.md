---
trdd-id: CQ13W3P2
title: specgrep does not see a document in a subfolder of design/specs and does not say so
column: backburner
status: tasked
created: 2026-12-24T17:33:57+0100
updated: 2026-12-24T17:55:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [specgrep]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-24T17:33:57+0100
---

# specgrep does not see a document in a subfolder of design/specs and does not say so

Found on 2026-12-24 while the list of refusal messages was brought up to date. SPEC_KIND in src/lib/pillar/kinds.ts names three folders: design/specs/ itself, proposals/ and archived/. The four documents of design/specs/kanbangrep/ are in none of them. specgrep show --path and edit --path refuse each of them as not a spec document, and the list, the search and lint pass over them without a word. The help says that every write to a spec goes through this tool, so the list of refusal messages was edited by hand.

## Acceptance

- [ ] specgrep lists, searches, shows, edits and lints a document in any subfolder of design/specs, or names it as left out; a test holds it
- [ ] the four documents in design/specs/kanbangrep/ can be shown and edited, and lint has no new finding about them, or the findings are dealt with

## Notes

- 2026-12-24, measured with the build of 0.3.0: the list and lint exit 0 and name none of the four documents, a search for the title of one finds nothing (exit 1), show --path refuses all four, edit --path refused both that were tried (the exit code was read for one: 2). The rest follows from the three folders in kinds.ts.

## Approval log

- 2026-12-24T17:33:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
