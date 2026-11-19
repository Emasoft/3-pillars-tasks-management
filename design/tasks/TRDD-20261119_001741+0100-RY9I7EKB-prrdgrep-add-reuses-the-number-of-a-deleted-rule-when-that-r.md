---
trdd-id: RY9I7EKB
title: prrdgrep add reuses the number of a deleted rule when that rule had the highest number
column: dev
status: tasked
created: 2026-11-19T00:17:41+0100
updated: 2026-11-19T03:43:12+0100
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
implementation-commits: [8af1f56]
---

# prrdgrep add reuses the number of a deleted rule when that rule had the highest number

## Issue
Measured on a scratch corpus made by `prrdgrep init` in the session scratchpad, 2026-11-19, main session: rules S1.1, S2.1, S3.1; S3.1 deleted with the `edit --replace "" --allow-empty-replace` recipe; the next `add silver` printed `added S3.1`. The base rule `rules/prrd-design-rules.md` (line 60: a number is never reused, even after deletion) and the help of `add` ("Number = max+1 over BOTH tiers (numbers are never reused)") both say this cannot happen. A TRDD citing `PRRD S3.1` then names a different rule.
## Task
Keep a record of retired numbers (or another way the next number never repeats one ever used) and pin it with a test.
## Acceptance
- [ ] After the highest-numbered rule is deleted, add assigns a number never used before.

## Approval log

- 2026-11-19T00:17:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T03:43:07+0100 — column → dev. increment 1 of 3 committed (8af1f56); increment 2 dispatched to a worker

## STATE

Where it stands 2026-11-19: the fix keeps the highest rule number ever declared in a frontmatter line highest-rule-number of PRRD.md, in 3 increments. Increment 1 is committed (8af1f56): new PRRDs carry the line, and prrdgrep init --upgrade adds it to an existing PRRD (CRLF kept). Increment 2 is dispatched: add takes max(body, record)+1, an edit that removes a declaration raises the record in the same write, the guard refuses lowering it, init --upgrade also creates a minimal frontmatter for a PRRD with none. Increment 3: help and rules text. Briefs in docs_dev/RY9I7EKB/.
