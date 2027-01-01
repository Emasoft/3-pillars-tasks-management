---
trdd-id: 6J0BA0JS
title: machine-readable error codes that tell usage and authorship refusals from tool failures
column: complete
status: archived
created: 2026-12-11T04:16:19+0100
updated: 2026-12-26T19:47:10+0100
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
approval-datetime: 2026-12-11T04:16:19+0100
implementation-commits: [5a0993c8]
---

# machine-readable error codes that tell usage and authorship refusals from tool failures

Proposal 3 of GitHub issue 46, split from TRDD-3TO6TJQT. Asked: stable machine-readable diagnostics that tell usage and authorship errors of trddgrep from real tool failures. Today these refusals exit 2 with a text message. Not designed yet.

## Design

- 2026-12-25, main agent. Read before: src/scripts/trddgrep.mjs has 75 places that end with exit 1, 2 or 3, src/lib/pillar/cli.ts 22 calls of die or dieRefused, and the list of refusal messages has 175 rows. Exit 2 stands today for a wrong option, a missing author, a rule of the TRDDs that forbids the write, a changed file, and a tool that could not run. The store already tells some of them apart (75 results with 400, 404 or 409), and the CLI drops that.
- Six classes: USAGE (the command line is wrong), AUTHOR (no usable author, or one that is no identity), NOT-FOUND (no such TRDD, rule, section or corpus), RULE (the command is right and a rule refuses the write), STALE (the file changed since it was read: read again and repeat), FAILED (the tool could not do its work). A refused answer in part, exit 3, is PARTIAL.
- Where: one more line on stderr, the last one: error-class: <CLASS>. Only when it is asked for, with the option --error-class of every verb of the three tools or with THREEP_ERROR_CLASS=1, because other programs read stderr as it is. Messages, stdout and exit codes stay as they are.
- How no place is forgotten: one function ends the program and takes the class, and a test refuses any other process.exit with 1, 2 or 3 in the three tools. An error that nobody classified is FAILED, never a guess.

## Acceptance

- [x] each of the seven classes is printed for a real case of trddgrep, and those that prrdgrep and specgrep have for them too; held by tests
- [x] without the option stdout, stderr and the exit codes are what they were; held by a test over the cases above
- [x] a test fails when a tool ends with 1, 2 or 3 without a class
- [x] the help and the contract notes for consumers name the option and the classes, and issue 46 is answered after the release

## Evidence

- 2026-12-25: tests/error-class.test.mjs holds 38 refusals of the three tools, PARTIAL in all three, the answers that have no class, the option after the end marker, and that only src/lib/pillar/finish.ts ends a tool with a code that is not 0. All pass; 114 tests of the files that check messages and help pass too. The build of 0.4.0 and the new one gave the same stdout, stderr and exit code for 47 commands without the option.
- 2026-12-26: 0.5.0 is released and installed. With the installed copy wrong use, an author that is no identity and an unknown id end with USAGE, AUTHOR and NOT-FOUND, the other three tools with USAGE, the variable works like the option, and without both no class line is printed. Issue 46 is answered and closed. The help and docs/trddgrep-contract-notes-for-consumers.md name the option and the classes.

## Approval log

- 2026-12-11T04:16:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T04:50:22+0100 — column → design by main-agent@3-pillars-tasks-management. taken up for issue 46; built after the release of 0.4.0, so that the tested state is not touched.
- 2026-12-25T06:51:46+0100 — column → testing by main-agent@3-pillars-tasks-management. built and tested; the last box waits for the release after 0.4.0 and the answer to issue 46. Skipped design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
- 2026-12-26T19:47:10+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.5.0, tried with the installed copy, issue 46 answered. Skipped ai_review (--allow-skip).
