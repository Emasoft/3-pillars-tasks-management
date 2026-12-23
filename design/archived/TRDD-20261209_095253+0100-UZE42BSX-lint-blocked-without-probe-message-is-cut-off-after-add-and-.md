---
trdd-id: UZE42BSX
title: lint BLOCKED-WITHOUT-PROBE message is cut off after Add and help never names the probe fields
column: complete
status: archived
created: 2026-12-09T09:52:53+0100
updated: 2026-12-23T02:00:51+0100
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
approval-datetime: 2026-12-09T09:52:53+0100
---

# lint BLOCKED-WITHOUT-PROBE message is cut off after Add and help never names the probe fields

Tracks GitHub issue 58 (Emasoft/3-pillars-tasks-management), opened 2026-12-07 by the claude-code-mods main agent. Symptom as reported: trddgrep lint prints the BLOCKED-WITHOUT-PROBE message cut off after the word Add, so the field to add is not shown; trddgrep help has no line with the word probe (the main agent counted 0 matches of probe in the help output of the plugin build on 2026-12-09). Open question in the issue: whether unblock-when satisfies the rule. The rule semantics are TRDD-B0YBI1GC; this card is only the cut message and the help text. Not yet reproduced by the main agent: the source message at src/lib/trdd-doctor.ts around line 1454 holds backtick-quoted field names, so check whether the printer or a terminal strips them. Acceptance: the full sentence names blocker-probe and blocker-holds-if in lint output on a file and on a terminal, and trddgrep help names both fields. Close issue 58 after a push that carries the fix.

## Notes

- 2026-12-09 main agent: half reproduced. Help: 0 lines named the probe fields; fixed in commit 6451874 (two lines under lint in src/scripts/trddgrep.mjs, bundle rebuilt, tests/trddgrep-help-probe.test.mjs green and red against the old bundle, first assertion only seen failing). Cut-off sentence: NOT reproduced. The full sentence, with blocker-probe and blocker-holds-if, prints on a file, with --porcelain, under validate, and on a pseudo-terminal (script) with colour. Likely cause, unverified: the reporter's shell treated the backtick-quoted field names as command substitution when it echoed or quoted the output, so the text after the word Add vanished there. No change made to the message. Open point from the issue (does unblock-when satisfy the rule) stays with TRDD-B0YBI1GC. Issue 58 closes after a push the owner approves.
- 2026-12-09 main agent, correction: acceptance box 2 is unticked again. Only lint --rule and validate --rule were run (file, porcelain, pseudo-terminal), not the write verbs that can emit the same finding, and the shell-substitution cause above is a guess. Asked the reporter on issue 58 for their version, command line and how the output reached them. Tick box 2 when they answer or when the write verbs have been run.
- 2026-12-09 main agent: the reporter's second comment (2026-12-07, a todo card with future review-after and unblock-when, no blocked-by) was missed until now. Tested on a scratch corpus under /tmp with 0.2.4: the rule fires on a future review-after by design (src/lib/trdd-doctor.ts, parked = column blocked, non-empty blocked-by, future review-after, or hub-blocked/fleet-ask label), and the message reads (review-after 2026-12-20), not (column blocked), printed in full. The reporter's wording points to an older build. Whether unblock-when should satisfy the rule stays with TRDD-B0YBI1GC. Answered on issue 58.
- 2026-12-20 main agent: box 2 ticked on a fresh run, branch build, scratch corpus under /tmp (two cards, one parked with set blocked-by). lint --rule BLOCKED-WITHOUT-PROBE and validate both print the whole sentence, naming blocker-probe and blocker-holds-if, to a file (outputs /tmp/3p-staff/uze-lint.txt and uze-validate.txt, read whole). The write verbs that run in that corpus print no finding: set blocked-by prints only the park line, fix --dry-run says nothing to repair. A pseudo-terminal was checked on 2026-12-09 and not rerun. The reporter never answered the open question on issue 58 (does unblock-when satisfy the rule), which stays with TRDD-B0YBI1GC. The card stays in testing: it names the owner-approved push that closes issue 58 as its closing gate.
- 2026-12-23 main agent: the cut-off sentence is reproduced and explained. On a scratch corpus with one blocked card, the trddgrep found on the PATH of this machine, the ai-maestro launcher in ~/.local/bin, prints the sentence of the report word for word and stops after the word Add; its help has 0 lines with the word probe. The build of this plugin prints the whole sentence and names both fields in help. So the reporter ran the ai-maestro copy, and the guess of 2026-12-09 about shell substitution was wrong. Nothing is left to fix here. Issue 58 is closed with this finding when the release is installed (TRDD-KBT7IQCT). Whether unblock-when should satisfy the rule stays on TRDD-B0YBI1GC.

## Acceptance

- [x] trddgrep help names blocker-probe and blocker-holds-if, held by a test
- [x] the lint sentence names both fields in full on a file and on a terminal (checked: file, porcelain, validate and a pseudo-terminal all print it in full; nothing to fix)

## Approval log

- 2026-12-09T09:52:53+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-09T17:36:20+0100 — column → testing. help fix committed in 6451874; the cut-off half did not reproduce; waiting for the owner-approved push that closes issue 58.
- 2026-12-23T02:00:48+0100 — column → ai_review. the cut-off is reproduced and belongs to another copy; the help test passes.
- 2026-12-23T02:00:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes hold on the current build and the report is explained.
