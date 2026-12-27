---
trdd-id: 3ZKNXMK3
title: a link in a project leads into the folder of an agent group
column: testing
status: tasked
created: 2026-12-28T00:03:52+0100
updated: 2026-12-28T00:25:19+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-28T00:03:52+0100
---

# a link in a project leads into the folder of an agent group

Found on 2026-12-28 by the simulations of TRDD-PA2DC9T1, by trial, in 0.5.0 and in the release candidate. The four tools and the kanban page refuse the design folder of an agent group (GitHub issue 21), but only the design folder itself was looked at. Two ways led around it:

1. A project whose design/tasks, proposals, archived, specs or requirements is a link into the folder of a group, or that holds one card or document that is such a link. The tools read the group, and with a linked folder they wrote in it (set, new, edit of a clause).
2. On macOS, the path of the folder by its number (/.vol, device, number). It shows no name of a folder above it and has no real path, so neither the comparison of names nor that of the folders on the path saw the group.

## Design

The way up is also asked of the system itself (".."), which knows it for each path. The parts of a design folder that the tools open are looked through for links, and each link is judged like a design folder; one that leads to a group refuses the whole folder. Links that lead elsewhere stay allowed. The page leaves out only the linked folder or card and shows the rest of the project.

Not covered: a hard link to a card of a group, which nothing can tell from a card of the project, and a program that opens the files directly.

## Acceptance

- [x] each linked part, a linked card in it, a linked document in a subfolder of specs and a linked card in a linked folder are refused by all four tools, reading and writing, held by a test that failed before
- [x] the path by number is refused, for the design folder, the folder of the group and a group folder that is not there yet, held by a test that failed before
- [x] the kanban page shows no card of the group and all others of the project, held by a test
- [x] links that lead elsewhere, to nothing or to themselves change nothing, held by a test
- [ ] it is in a release

## Approval log

- 2026-12-28T00:03:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-28T00:25:19+0100 — column → testing. found, fixed and tested the same night; the release is what is left. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
