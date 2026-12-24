---
trdd-id: WY9140OP
title: lint keeps branches for a header without a closing line that the reader now refuses
column: complete
status: archived
created: 2026-12-23T17:31:27+0100
updated: 2026-12-24T21:57:16+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T17:31:27+0100
---

# lint keeps branches for a header without a closing line that the reader now refuses

## Task

Since TRDD-BIARK6KN (R6) the reader refuses a TRDD whose header has no closing line, and lint reports it as UNPARSEABLE. `src/lib/trdd-doctor.ts` still has text for such a TRDD in the rules on `status` and `scope`, and a comment in the fixer that says it is reached. No test reaches these branches any more, as far as the change of tests/scope-classifier.test.mjs shows; that they are unreachable is read from the code, not proven.

## Acceptance

- [x] it is shown for each branch whether a TRDD or another document can still reach it
- [x] the unreachable ones are gone, and the comment in the fixer says what is true

## Findings

- 2026-12-23, tried with eight files. Refused by the reader, so none of the branches is reached: a header without a closing line, a file that is only YAML, one that is only a `---`, and a LOCAL card of that shape with `scope: project`. The branch of the scope rule needs a header that was read, so it is dead.
- The branch of the status rule is NOT dead: a TRDD with no header at all reaches it, and there its message is wrong. It says that the header has no closing line and that both have to be added by hand; `fix` builds the whole header. But fix leaves `status:` out of the header it builds, so it takes a second run.
- 2026-12-24, from the review: a TRDD that starts with four dashes was promised a repair that fix refuses. It is no TRDD without a header but one with a damaged one; TRDD-NG8SIGQ6 lets the reader say so.

## Evidence

- 2026-12-23: the dead branch and its helper are gone, and with them one more read of the file for each finding. Lint now promises the repair for a TRDD with no header, and fix writes `status:` into the header it builds: tests/write-verbs-parse-error.test.mjs. The comment in the fixer says why nothing is written when the closing line is missing. 341 tests of the files that use these rules pass.
- 2026-12-24: released in 0.3.0. The full suite with its tests passed twice in the publish run of 0.3.0, and the push went through.

## Approval log

- 2026-12-23T17:31:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:57:05+0100 — column → ai_review. The work was done before the release; the evidence was read again by the main agent.
- 2026-12-24T21:57:16+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
