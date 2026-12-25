---
trdd-id: CQ13W3P2
title: specgrep does not see a document in a subfolder of design/specs and does not say so
column: complete
status: archived
created: 2026-12-24T17:33:57+0100
updated: 2026-12-25T08:01:47+0100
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
implementation-commits: [3868c74c]
---

# specgrep does not see a document in a subfolder of design/specs and does not say so

Found on 2026-12-24 while the list of refusal messages was brought up to date. SPEC_KIND in src/lib/pillar/kinds.ts names three folders: design/specs/ itself, proposals/ and archived/. The four documents of design/specs/kanbangrep/ are in none of them. specgrep show --path and edit --path refuse each of them as not a spec document, and the list, the search and lint pass over them without a word. The help says that every write to a spec goes through this tool, so the list of refusal messages was edited by hand.

## Acceptance

- [x] specgrep lists, searches, shows, edits and lints a document in any subfolder of design/specs, or names it as left out; a test holds it
- [x] the four documents in design/specs/kanbangrep/ can be shown and edited, and lint has no new finding about them, or the findings are dealt with

## Notes

- 2026-12-24, measured with the build of 0.3.0: the list and lint exit 0 and name none of the four documents, a search for the title of one finds nothing (exit 1), show --path refuses all four, edit --path refused both that were tried (the exit code was read for one: 2). The rest follows from the three folders in kinds.ts.

## Plan

- 2026-12-24, from reading the code: listDocuments in src/lib/pillar/store.ts gives the files of one folder to the list, the search, lint, the index and edit --path. For the spec kind, and only there, each of the three folders is to be read with its subfolders: design/specs without proposals/ and archived/, and these two with whatever is below them, so that no file comes twice.
- A linked folder is not read, because it can lie outside the corpus. It is named on stderr as left out, and the list, the search and lint then end with exit 3, the code that the help gives for a partial answer. A linked file that stands directly in one of the three folders is read today and stays read; below them the same rule holds, so that nothing that is seen today goes away.
- show --path has a check of its own in spec-read.ts, which knows the three folders only; it has to accept the folders that listDocuments reads and keep its refusal of links.
- The two other places that read a folder, in index-verify.ts and index-decision.ts, look for index files and for the zones of TRDDs, not for specs, and stay as they are.
- Measured on 2026-12-24: SPEC_DECLARATION_RE, the pattern by which lint knows a record of a spec, matches no line of the four documents. The pattern for citations of the spec kind is defined in kinds.ts and used nowhere in src/, hooks/, scripts/ or tests/, so no lint of citations exists that could report them.
- Tests: a document in a subfolder of design/specs, of proposals/ and of archived/, one two levels down, a linked folder that is named with exit 3 and not read, a linked file that is read as before, no file twice, and corpora of all three kinds without subfolders that list what they listed before.

## Evidence

- 2026-12-25: specgrep reads the subfolders of its three folders; a linked folder is named on stderr and the answer is partial. tests/spec-subfolders.test.mjs, 6 tests, all pass; the five that were written first fail on the build of 0.4.0. On the specs of this project lint reads 12 documents instead of 8 and is clean, show --path gives each of the four documents of design/specs/kanbangrep/ whole, and one of them was edited with the tool.

## Approval log

- 2026-12-24T17:33:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T08:01:47+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested in one step; it ships with the release after 0.4.0. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
