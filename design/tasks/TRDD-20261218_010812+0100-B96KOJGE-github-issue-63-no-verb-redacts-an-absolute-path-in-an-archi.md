---
trdd-id: B96KOJGE
title: GitHub issue 63 no verb redacts an absolute path in an archived card
column: blocked
status: tasked
created: 2026-12-18T01:08:12+0100
updated: 2026-12-18T20:41:39+0100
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

2026-12-18 main agent: a redact verb must write to design/archived/, which the USER ruling of 2026-09-24 forbids (archivedWriteRefusal, TRDD-MQE5D28T D8). Same ruling question as TRDD-3ADY4QB5 and TRDD-S9CRV1XS. No code until the USER rules. Options: (a) a redact verb as a narrow exception: archived or finished card, body only, one absolute path to a relative or placeholder form, no updated bump, dated Approval log line without the old path; (b) keep the ruling: issue 63 is refused and the reporting project excludes design/archived/ from its release gate, or edits by hand.

## Notes

2026-12-18 research report: reports_dev/cheap-worker/20261218_203439+0100-issue63-research.md (gitignored). Its test list misses two verb lists found by review: tests/positional-args.test.mjs:447-471 and tests/no-aimaestro-writes.test.mjs:146-175.

## Approval log

- 2026-12-18T01:08:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:14:26+0100 — column → todo. open issue 63 reports a blocked release in another project.
- 2026-12-18T20:40:41+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
