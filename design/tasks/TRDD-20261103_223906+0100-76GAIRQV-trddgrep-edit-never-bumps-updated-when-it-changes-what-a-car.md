---
trdd-id: 76GAIRQV
title: trddgrep edit never bumps updated when it changes what a card asserts
column: backburner
status: tasked
created: 2026-11-03T22:39:06+0100
updated: 2026-11-03T23:03:23+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T22:39:06+0100
---

# trddgrep edit never bumps updated when it changes what a card asserts

## Approval log

- 2026-11-03T22:39:06+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Finding

Measured 2026-11-03 at 0fff3dc on a scratch copy: trddgrep edit YTMZIMXM --at-line <title line> --expect <title> --replace "<title> x" exits 0 and leaves updated: unchanged. TRDD rule 7 says an edit that changes what a card asserts bumps updated: and a mechanical repair does not; set, append and check-box bump by default with --no-bump to opt out, and edit accepts --no-bump as a no-op. edit is the line-level compare-and-swap shared with prrdgrep and specgrep and by design writes only the lines named, so this is a decision, not only a fix. Actual staleness so far is probably small: most batches also ran append or set on the same card.

## Done when

- [x] decide: edit bumps updated: by default on a TRDD card (--no-bump opts out, like set, append and check-box), or stays raw and the help says so
- [ ] if it bumps: the bump is written under the same lock as the edit, and an --at-line that targets updated: itself is handled
- [ ] prrdgrep and specgrep edit unchanged (no updated: field), checked
- [ ] a test for each, each with a mutation
Decided 2026-11-03 under the USER directive "fix all the tools issues.": edit bumps updated: by default on a TRDD card, --no-bump opts out, like set, append and check-box (rule 7 is the default reading; the 0fff3dc caller sweep found no scripted trddgrep edit call); the USER can reverse this.
