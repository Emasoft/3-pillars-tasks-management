---
trdd-id: 8RDZ6IM6
title: hidden, bidi and tag characters pass the one-line value check
column: complete
status: archived
created: 2026-12-12T23:53:18+0100
updated: 2026-12-23T20:31:59+0100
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
approval-datetime: 2026-12-12T23:53:18+0100
---

# hidden, bidi and tag characters pass the one-line value check

Zero-width, bidi override and tag characters pass both readers unchanged; they reorder or hide text for a human or an agent reading a card. The doc comment above the class says it blocks a hidden control, which it does not for these. Decision needed, refuse the format characters in header and log text, or document the limit. Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [x] I reproduced it on a scratch card under /tmp before a fix is built
- [x] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

2026-12-13 reproduced by me on a scratch corpus: set exits 0 for a free field holding a bidi override plus a zero-width character, and for a title holding a tag character; the title write also renames the file. Hidden and direction-changing characters pass the one-line class. Whether to refuse them is a design choice for phase 2: the card text a human reads can differ from what is stored.
- 2026-12-23: decided: refused in titles, fields, notes, log lines, the text of new, and any text that edit adds. The zero-width joiner and non-joiner and the two direction marks stay allowed, because emoji and several scripts are written with them. Before the change seven such characters passed set, append and move on the branch; the test failed then and passes now.

## Approval log

- 2026-12-12T23:53:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:31:59+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
