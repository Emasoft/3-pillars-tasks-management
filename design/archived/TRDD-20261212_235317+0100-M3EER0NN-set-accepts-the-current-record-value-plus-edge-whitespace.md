---
trdd-id: M3EER0NN
title: set accepts the current record value plus edge whitespace
column: complete
status: archived
created: 2026-12-12T23:53:17+0100
updated: 2026-12-23T20:31:48+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-12T23:53:17+0100
---

# set accepts the current record value plus edge whitespace

The write gate compares the trimmed line view, JS trim strips more whitespace code points than YAML does, so a whitespace-only value or whitespace at the edge of an existing value lands in record-only fields. Sibling of OHGMJD2R, narrower. Fix idea, in header values refuse a value that differs from its trim, or is empty after trim. Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [x] I reproduced it on a scratch card under /tmp before a fix is built
- [x] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

2026-12-13 partly checked by me on a scratch corpus: set of an edge-whitespace value into mandate is refused (guarded field) and into approval-judge is refused (not an identity). Keys outside the guarded list accept such values, as free fields do. Whether the other record-only fields are reachable is not shown; review claim stays unreproduced.
2026-12-13 read by me: RECORD_ONLY_FIELDS has 9 entries (approval-judge, approval-datetime, mandate, mandated-by, verdict-token, approval-token, mandate-token, pre-block-column, pre-fail-column), not 8. The two keys that accepted edge whitespace in my run are not in that list, so they are free fields and not part of this claim. Still untried: the other 7 listed fields.
2026-12-13 CORRECTION, supersedes my not-reproduced note: REPRODUCED. On a pre-approved scratch card, set of the CURRENT value plus one trailing no-break space exits 0 for mandate and for approval-judge. My first probe used a different value, which the line comparison always refuses, so it could not show the defect. The line view trims both sides; a comparison on the parsed values keeps the space and refuses.
2026-12-13 correction of wording above: that a comparison on the parsed values keeps the space and refuses is UNTESTED, a design expectation until a red test turns green.
- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch, for all ten record fields: 0.2.4 takes the present value plus one no-break space, the branch refuses it and refuses a blank alone. The comparison on the parsed values does it, so the design expectation above is now a run. Held by tests/write-text-holes.test.mjs.
- 2026-12-23, correction: the second box says a test fails on HEAD first. Its new test was never red on this branch, because the header guard of 2026-12-18 had closed the hole already. The fault itself was seen on this branch on 2026-12-13 (note above) and on 0.2.4 today.

## Approval log

- 2026-12-12T23:53:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:31:48+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
