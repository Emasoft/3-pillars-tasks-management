---
trdd-id: EKGB37DI
title: the requirements-drafts mod runs a subagent after each golden rule that writes the silver rules the rule needs
column: blocked
status: tasked
created: 2026-11-20T01:39:25+0100
updated: 2026-11-20T06:24:46+0100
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
approval-datetime: 2026-11-20T01:39:25+0100
npt: []
blocked-by: [WYTB5TM5]
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-WYTB5TM5-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
pre-block-column: todo
---

# the requirements-drafts mod runs a subagent after each golden rule that writes the silver rules the rule needs

## USER order (2026-11-20, verbatim)

it is true that golden rules are user only. but the user can ask the main agent to add a golden rule for him. or use the mod requirements-drafts to add/update/remove golden rules via a subagent and a classifier model. the important thing is that the provenance of the golden rule is the user. silver rules instead are not from the user, but are rules added autonomously by the agent to augment and add derived rules that are not mentioned by the user but are implicit or needed to ensure the correct golden rules implementation and working, and that ensure that the system is always in a valid state even after the golden rule is implemented. silver rules are like supporting bridges and safeguards/safenets necessary for the golden rule to be actually feasible without introducing issues. The requirements-drafts mod, everytime a golden rule is added, should launch a subagent to examine all rules and find out holes and potential issues that the golden rule may introduce and write silver rules to make the golden rule work without breaking the whole application or library. identify all potential issues deriving from the introduction of the new golden rule and create the appropriate silver rules to mend the holes of the golden rule and adapt the project to work and prevent it to end in an invalid state.

## Task
After each golden rule the requirements-drafts mod adds, the mod launches a subagent. The subagent reads the rules of the project PRRD through prrdgrep (never the whole file, PRRD G37.1). It finds the holes and issues the new golden rule can introduce: a conflict with another rule, a state of the project that the rule makes invalid, a missing prerequisite, an effect on code or data. It writes silver rules that close each hole, so the project stays in a valid state once the golden rule is implemented. Built by the mods-expert-developer agent only (PRRD G53.1), on top of TRDD-WYTB5TM5, the converter that writes the golden rules.

## Acceptance
- [ ] Each golden rule the drafts mod adds starts the silver-rule subagent once, asynchronously.
- [ ] Each silver rule it writes names the golden rule it supports and the issue it prevents, and passes the duplicate check against the existing rules.
- [ ] A fixture golden rule with a known hole produces a silver rule that closes it; a fixture golden rule with no hole produces none.
- [ ] (derived by the main agent, not in the USER words) A conflict between two golden rules is not closed by a silver rule: the subagent writes nothing for it and puts the question in the review pane for the USER.

## Approval log

- 2026-11-20T01:39:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T01:39:48+0100 — column → todo by main-agent@3-pillars-tasks-management. USER order of 2026-11-20 quoted on the card; its build waits on TRDD-WYTB5TM5 (npt).
- 2026-11-20T06:24:45+0100 — column → blocked by main-agent@3-pillars-tasks-management. waits on the converter TRDD-WYTB5TM5; npt replaced by blocked-by (GRAPH-TWO-PARENTS).

## Notes

- 2026-11-20 main agent: npt [WYTB5TM5] is replaced by blocked-by [WYTB5TM5]. WYTB5TM5 is already the npt child of TRDD-N1WOZXB3 (its parent-trdd), and src/lib/trdd-graph.ts lines 543-548 flag a card claimed by two parents (GRAPH-TWO-PARENTS). This card only waits on the converter.
