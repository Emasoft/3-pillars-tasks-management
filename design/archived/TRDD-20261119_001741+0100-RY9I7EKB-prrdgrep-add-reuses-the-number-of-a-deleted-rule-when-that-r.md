---
trdd-id: RY9I7EKB
title: prrdgrep add reuses the number of a deleted rule when that rule had the highest number
column: complete
status: archived
created: 2026-11-19T00:17:41+0100
updated: 2026-11-19T04:12:51+0100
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
approval-datetime: 2026-11-19T00:17:41+0100
implementation-commits: [8af1f56, b0a5cdd, ceb9577]
---

# prrdgrep add reuses the number of a deleted rule when that rule had the highest number

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: rules S1.1, S2.1, S3.1; S3.1 deleted with the `edit --replace "" --allow-empty-replace` recipe; the next `add silver` printed `added S3.1`. The base rule `rules/prrd-design-rules.md` (line 60: a number is never reused, even after deletion) and the help of `add` ("Number = max+1 over BOTH tiers (numbers are never reused)") both say this cannot happen. A TRDD citing `PRRD S3.1` then names a different rule.
## Task
Keep a record of retired numbers (or another way the next number never repeats one ever used) and pin it with a test.
## Acceptance
- [x] After the highest-numbered rule is deleted, add assigns a number never used before.

## Approval log

- 2026-11-19T00:17:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T03:43:07+0100 — column → dev. increment 1 of 3 committed (8af1f56); increment 2 dispatched to a worker
- 2026-11-19T04:12:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix committed in 8af1f56, b0a5cdd, ceb9577; acceptance box ticked; verified by probe and single test files.

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19

Done 2026-11-19 in 3 commits. 8af1f56: new PRRDs carry the frontmatter line highest-rule-number, and prrdgrep init --upgrade adds it to an existing PRRD. b0a5cdd: add numbers one past max(declared, record); an edit that removes a declaration raises the record in the same locked write and is refused on a PRRD with no record; the guard refuses lowering or dropping the record; init --upgrade adds frontmatter to a PRRD that has none. ceb9577: init --upgrade exits 2 on an unreadable record; help and rules text name the record. Verified: a probe on the built dist (delete S3.1, next add gives S4.1; renumbering refused); prrd-init 44/44, prrd-add-edit 28/28, edit-expect-flags 37/37 and the other touched test files alone. Remaining limit, stated in the rules: a rule deleted by hand in an editor can leave its number reusable. This STATE section sits at the end of the card because trddgrep append writes at the end (TRDD-39Z8EMI9).
