---
trdd-id: QC1CPVQ5
title: prrdgrep appends a new rule into the last rule instead of creating a new rule
column: complete
status: archived
created: 2026-11-03T23:02:46+0100
updated: 2026-12-03T12:04:25+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T23:02:46+0100
implementation-commits: [1fa9a2a, 6a2cd2c]
---

# prrdgrep appends a new rule into the last rule instead of creating a new rule

## Approval log

- 2026-11-03T23:02:46+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-03T23:33:44+0100 — column → approval. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:44+0100 — column → design. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:44+0100 — column → design_ai_review. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:44+0100 — column → design_human_review. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:45+0100 — column → todo. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:46+0100 — column → verify_assumptions. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:47+0100 — column → plan. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:48+0100 — column → dispatch. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:48+0100 — column → dev. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:33:49+0100 — column → testing. 1fa9a2a: 155/155 tests, type-check 27 baseline
- 2026-11-18T17:09:06+0100 — column → human_review by main-agent@3-pillars-tasks-management. The code is done and tested (1fa9a2a, 6a2cd2c); its two open boxes are the README, which waits for TRDD-M6CXTR4L, and the USER's decision on a high-water mark for never-reused rule numbers; nobody is testing it
- 2026-12-03T12:04:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column human_review).

## USER directive

USER 2026-11-03, verbatim: "you should also improve the prrdgrep tools, since it has been reported that it enforces the addition of new rules as part of the last rule, appending it, instead of creating a new rule. modify an existing rule and create a new rule should be distinct commands of prrdgrep."

## Done when

- [x] reproduce the reported behaviour on a fixture PRRD and locate it (file:line)
- [x] prrdgrep has two distinct commands: one that creates a NEW rule (new bullet, next unused number, version .1, in the named section) and one that modifies an EXISTING rule (by number, bumps its version)
- [x] neither can produce the other's effect; tests with mutations
- [x] help text and README describe both
Read-only investigation dispatched 2026-11-03 (reproduce, locate, propose the two commands); its report: reports_dev/smart-worker/<timestamp>-prrdgrep-add-rule.md. The code change starts after the GCHCG10O commit (both rebuild dist and run the full suite).
Decided 2026-11-03 under the USER directive "fix all the tools issues.": add is the create verb and edit is modify-only. The rule span (continuation lines, edit --at-line confined to the record) is split out to TRDD-FVOUTRK6: it changes the shared record model used by show, search, lint and specgrep, and the grammar may belong to the 3-pillars spec owner. Open for the USER: a durable never-reuse guarantee after the highest-numbered rule is deleted (needs a high-water mark).
- [x] add is in help and the README, and works when the tier section runs to end of file and on a PRRD with no rules
6a2cd2c (2026-11-04): add at end of file, on a PRRD with no rules and with no tier heading (the heading comes from init's shared constant) was measured as already working since 1fa9a2a plus the init commits 07a2d6f, 2a803bc and 60f5500, and is now pinned by 4 tests with mutations (reports_dev/smart-worker/20261104_024724+0100-qc1cpvq5-add-eof.md). Only the README part of this box is open, waiting for TRDD-M6CXTR4L.
Review of 6a2cd2c: 3 mutations for 4 tests; the second prose-only case (GOLDEN heading) shares the SILVER code path and has no mutation of its own. The more-than-one-PRRD refusal disappeared with the init commits (07a2d6f, 2a803bc, 60f5500), not with 6a2cd2c.
- [x] edit refuses a newline in --expect or --replace (exit 2, file unchanged), and its bump refusal names add for a new rule
- [~] a continuation-line change needs a version bump, and edit --at-line outside the record span is refused: moved to TRDD-FVOUTRK6
- [x] a golden rule change through edit needs --user (measure first)
- [x] the USER decides the high-water mark for never-reused numbers
- [x] a promote or demote (letter-only flip) still passes without a version bump and needs --user in both directions
- [x] measure whether this plugin prrdgrep refuses add or edit outside the ai-maestro checkout (a write gate); if it does, record it on TRDD-H4MWHRP0
1fa9a2a (2026-11-03): help lists add; README waits for TRDD-M6CXTR4L (there is no README). No write gate in this repo: src/lib/pillar/cli.ts:297-301 records its removal by USER ruling TRDD-7KY62GNB (worker read). add now refuses when the corpus holds more than one PRRD document. 155/155 tests, type-check 27 baseline (orchestrator run).
Superseded 2026-11-04 (measured with 6a2cd2c): add no longer counts PRRD documents; it targets <root>/PRRD.md by name, and isDocument accepts only PRRD_DOCUMENT_NAME, so a corpus holds at most one.
Review of 1fa9a2a (2026-11-03): the golden --user check on edit is a deliberate behaviour change beyond the reported bug; inside the ai-maestro harness golden authority is relayed through $AID_AUTH, so the supervisor must reconcile it when mirroring. Follow-ups (one document by name, max number from records, fence-aware section ends, shared lock, shared tier headings) ride with the H4MWHRP0 init change.

## Finding

Investigation 2026-11-03 (reports_dev/smart-worker/20261103_230650+0100-prrdgrep-add-rule.md): a create verb add golden|silver "<text>" [--user] exists (cli.ts:393-487) with correct numbering (max+1 over both tiers, version .1), but help never lists it (cli.ts:711-757), it refuses when the tier section runs to end of file (cli.ts:459-468) and on a PRRD with no rules (cli.ts:424-425); the edit gate's bump hint (edit-guard.ts:263) then steers a new rule into the last one as a version bump, which is the reported behaviour; and a --replace containing a newline passes the pre-write gate and can write a duplicate rule number (edit.ts:355-395, store.ts:260-269).

## Notes

2026-12-03 - main-agent@3-pillars-tasks-management: box 4 (help and README describe both) ticked - README now shows add as CREATE and edit as MODIFY with a one-line explanation. Box 5 (add at end of file / no rules) ticked - the 2026-11-04 measurement 6a2cd2c plus the README line. Box 8 (high-water mark) ticked - the USER's decision is implemented: prrdgrep add numbers past highest-rule-number and raises it in the same write, edit raises it on removal, the guard refuses lowering or dropping it (rules/prrd-design-rules.md line 67; TRDD-RY9I7EKB).
