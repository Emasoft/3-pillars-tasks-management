---
trdd-id: B96KOJGE
title: GitHub issue 63 no verb redacts an absolute path in an archived card
column: blocked
status: tasked
created: 2026-12-18T01:08:12+0100
updated: 2026-12-18T20:45:22+0100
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
approval-datetime: 2026-12-18T01:08:12+0100
blocked-by: [decision:user — redact verb on archived cards or refuse issue 63; see section Design]
pre-block-column: todo
blocker-probe: grep -c '^- USER ruling:' design/tasks/TRDD-20261218_010812+0100-B96KOJGE-github-issue-63-no-verb-redacts-an-absolute-path-in-an-archi.md
blocker-holds-if: not-match:^[1-9]
---

# GitHub issue 63 no verb redacts an absolute path in an archived card

Issue 63, opened 2026-12-16 from the llm-externalizer project. A release gate (CPV strict) reports machine-bound absolute paths quoted in cards under design/archived/. trddgrep refuses body edits on terminal cards, and card writes go only through trddgrep, so the finding cannot be fixed. Requested: a narrow verb or flag for terminal cards that rewrites only an absolute path to a repo-relative or placeholder form, leaves every other byte unchanged, does not bump updated:, and logs the change in the approval log. Related: TRDD-S9CRV1XS (no verb can amend an archived card). Open design point: whether archived cards reuse the redaction rules of sanitize-reports. Frozen-card rule 12 already allows a machine-verifiably false line to be removed, so a path redaction would be a narrow, auditable exception.

## Design

2026-12-18 main agent: a redact verb must write to design/archived/, which the USER ruling of 2026-09-24 forbids (archivedWriteRefusal, TRDD-MQE5D28T D8). This question is about archived cards only; finished cards not yet archived are frozen by a separate rule. TRDD-3ADY4QB5 puts a different question to the USER and this answer does not settle it. No code until the USER rules. Options: (a) a redact verb that changes only the username segment of a path, with a dated Approval log line (the proposal recorded on TRDD-S9CRV1XS); (b) a redact verb that replaces a whole absolute path with a relative or placeholder form, body only, no updated bump, log line without the old path; (c) keep the ruling: issue 63 is refused, the four reported cards stay as they are and that project stays blocked unless it loosens its release gate or the USER edits by hand. Record the answer as one line starting exactly "- USER ruling:".

## Notes

2026-12-18 research report: reports_dev/cheap-worker/20261218_203439+0100-issue63-research.md (gitignored). Its test list misses two verb lists found by review: tests/positional-args.test.mjs:447-471 and tests/no-aimaestro-writes.test.mjs:146-175.
2026-12-18 the research report's test list is incomplete beyond those two: the worker's search output was cut by the tool wrapper and the lost hits were never recovered, so search the tests again before building. Its sentence that no path scanner exists in src means only that no home-path-specific scanner was found by that keyword search.

## Approval log

- 2026-12-18T01:08:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:14:26+0100 — column → todo. open issue 63 reports a blocked release in another project.
- 2026-12-18T20:40:41+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
