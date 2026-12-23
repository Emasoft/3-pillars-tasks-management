---
trdd-id: 8S2Q4MOA
title: blockers are named explicitly and no search pattern takes part in them
column: complete
status: archived
created: 2026-12-23T03:16:15+0100
updated: 2026-12-23T07:24:51+0100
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
approval-datetime: 2026-12-23T03:16:15+0100
---

# blockers are named explicitly and no search pattern takes part in them

USER, 2026-12-23, verbatim: "i noticed you added a field called blocker_hold_if , followed by a bunch of search patterns. what the hell is that? that is not my design. in my design the blockers are listed explicitly as TRDD ids, or as names of projects. Explicitly. Have you any idea of the consequences of having a blocker defined by a search pattern? anything could become the blocker of the task! it just need to fit the pattern somehow, even by chance! TRDDs must be deterministic! a blocker is a task the TRDD depends on being completed, otherwise it itself cannot be completed! that is what a blocker is! you can translate "blocked by" into "dependent on the completition of" and there will be no difference. The one that is responsible for writing ther TRDD is also responsible to add the TRDDs that are required before the TRDD design or development can be started. Or if it is found out during development that a certain thing is required, then the TRDD of doing that thing is created, and its id is put in the "depends on" field. All deterministically. very specific. No arbitrary pattern."

Facts read on 2026-12-23: the fields blocker-probe (a command), blocker-holds-if (a pattern or an exit code) and blocker-probe-canary came with the ai-maestro code (commit 9998c96a, 2026-10-22) and are in 0.2.4. No code runs the command or uses the pattern: whether a card is blocked comes from blocked-by alone. But lint reports an error when a blocked card lacks them (BLOCKED-WITHOUT-PROBE), so agents wrote them by hand, and TRDD-B0YBI1GC made the verbs write them (89aaccd 2026-12-20, 4aa880e and 8d4e63d 2026-12-23). None of these commits is published.

## Acceptance

- [x] no verb writes blocker-probe or blocker-holds-if, and lint no longer asks for them
- [x] lint names the two fields and blocker-probe-canary on an open card as retired, to be removed, and never reads a pattern in them
- [x] help and the shipped rules do not mention them, and say that a blocker is a card or a project that must be completed first
- [x] a test shows that a card with an old pattern is blocked and released by its blocked-by alone

## Notes

- 2026-12-23 main agent: built. tests/blockers-explicit.test.mjs and the help test were red before (4 of 6) and pass now, 42 of 42 with the other blocker files. trddgrep fix took the fields off the open cards of this project; archived cards keep them as history. Cards of other projects are not touched: lint warns there once the release is installed. Question to the USER, not decided here: blocked-by also accepts an issue (gh:owner/repo#N), a card of another project (project:TRDD-id) and a human decision (decision:name), and the rules describe a list unblock-when with conditions on files, logs and dates.
- 2026-12-23, USER, verbatim: "must explicitly define in the specs how  are the one tasked to write the very specs of the 3-pillars tasks management system, so you canno just delete it and blame some error from the past. You must define the required field in the specs, and the specs are NORMATIVE, so if something is not in the specs, it must be removed." The spec is design/specs/3p-trdd-fields-v1.md. It answers the question of the note above: an issue and a decision are no blockers, they get a TRDD; unblock-when and review-after are removed.
- 2026-12-23, USER, verbatim: "one thing you can be sure is thst the TRDD is not open. the fields are all been defined, just updated and added in subsequent versions, but the resulting schema is binding and cannot be modified at all unless I decide to change something. Do not waste time searching for those fields, they are probably used as keywords for the grep, not as 'blocked by' or 'depends on'. You must add to the specs 'depends on' and 'blocked by' (a subset of 'depends on', where the id listed are the id of the TRDD not yet completed among the TRDD LISTED IN 'depends on'. Use this definition and stop searching for more. Just put the keywords and keyphrases searched by the trrdgrep or indexed by the trdd-indexer into some specific field and make it official specs." The first version of the spec had removed about 35 fields of the schema; they are back. One question is left to the USER in section 11: unblock-when.
- 2026-12-23, USER, verbatim: "it would be more correct call them 'key-phrases', since they are rarely composed by one single word. Even similar key-phrases are mutually exclusive (exemple: 'frontend-development', 'backend-development', 'frontend-testing', 'backend-testing', 'database-management', 'incident-response-testing', 'backend-security-audit', 'database-security-audit', 'frontend-security-development', etc.)"
- 2026-12-23, USER, verbatim, as corrected by the USER: "it is very simple: a TRDD is moved to the 'blocked' column when a TRDD it depends on (as written in the 'depends on' field, but that is something the agent writes after evaluating the task.. the ultimate truth to decide what are the TRDD required by the TRDD to be completed is the task (as described in the body of the TRDD) it not yet completed. Changes to the body of a TRDD (made during design, development or testing/review, etc.) can affect the TRDD the task depends on at any time. A dependency can be discovered simply because a test failed and it becomes clear that another part of the project need to be completed first. Annotating this in the metadata as 'depends on' field is only to record and remember it. Is this clear?" Written into 3P-FLD-200 and 203.
- 2026-12-23, USER, verbatim: "depends-on is the true list of dependencies. blocked-by is a subset of the depends-on list, specifically those that are not completed yet. all id in the blocked-by must be present in depends-on, but the opposite is not true."
- 2026-12-23, USER, verbatim: "I've also seen that there is an important field missing: the 'derived-trdds' field. this field will list the TRDDs that were created to bridge or cover the holes that would be created by the TRDD implementation. The agent creates a series of TRDDs that are needed for the main TRDD to work without breaking the program or leaving vulnerabilities or design holes." Written into 3P-FLD-607.

## Approval log

- 2026-12-23T03:16:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T03:24:32+0100 — column → dev. built at once on the order of the USER.
- 2026-12-23T03:24:34+0100 — column → testing. 42 of 42 tests pass; waits for the full suite of the release.
- 2026-12-23T07:24:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; see the commits that name this TRDD.
