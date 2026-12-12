---
trdd-id: 8RDZ6IM6
title: reported not reproduced - hidden, bidi and tag characters pass the one-line check
column: backburner
status: tasked
created: 2026-12-12T23:53:18+0100
updated: 2026-12-13T00:44:03+0100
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

# reported not reproduced - hidden, bidi and tag characters pass the one-line check

Zero-width, bidi override and tag characters pass both readers unchanged; they reorder or hide text for a human or an agent reading a card. The doc comment above the class says it blocks a hidden control, which it does not for these. Decision needed, refuse the format characters in header and log text, or document the limit. Source: the security review of commit edd1c9e, report design_dev/BIARK6KN/20261212_234324+0100-phase1-diff-review.md (exploit detail stays there). NOT reproduced by me yet; the reviewer measured it on the built CLI with gray-matter as a stand-in for the plugin reader.

## Acceptance

- [ ] I reproduced it on a scratch card under /tmp before a fix is built
- [ ] a test fails on HEAD and passes after, and the refusal leaves the design tree unchanged

## Notes

2026-12-13 reproduced by me on a scratch corpus: set exits 0 for a free field holding a bidi override plus a zero-width character, and for a title holding a tag character; the title write also renames the file. Hidden and direction-changing characters pass the one-line class. Whether to refuse them is a design choice for phase 2: the card text a human reads can differ from what is stored.

## Approval log

- 2026-12-12T23:53:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
