---
trdd-id: EOYBAMFS
title: the local cards of a project get no index because the code still calls their folder retired
column: backburner
status: tasked
created: 2026-12-27T20:37:40+0100
updated: 2026-12-27T20:37:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-27T20:37:40+0100
---

# the local cards of a project get no index because the code still calls their folder retired

Found on 2026-12-27 while GitHub issue 22 was closed. `isInTreeLocal` in src/lib/pillar/index-decision.ts refuses an index for <project>/.claude/local/design, "the retired in-tree LOCAL folder". Since the directive of the USER that folder is the place of the local cards, and ~/.claude/projects/<slug>/design is the old one. Tried on a scratch project: `env` says `index=none not-a-corpus`, a search finds a card and its change after an edit by hand, and no index file is made. So nothing is missed; the cost is a full read at each call. No large local board is known.

Also seen: box 1 of the archived TRDD-OTBTVSLA says that the skill uses the folders of the directive. The skill trdd-prrd-spec-commands names no folder of local cards at all; the rules do.

## Acceptance

- [ ] measured with 100, 1,000 and 5,000 local cards: the time of the board and of a search with and without an index; below a gain that is worth it, the decision stays and only its reason is corrected
- [ ] the place of an index for that folder is decided (the USER chose the old folder on 2026-10-24, when the cards lay there) and git never follows it
- [ ] a rule or the skill says where local cards lie, checked in the text

## Approval log

- 2026-12-27T20:37:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
