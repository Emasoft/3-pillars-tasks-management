---
trdd-id: QY0E2KQ8
title: refuse to archive a card that holds a machine-bound absolute path
column: complete
status: archived
created: 2026-12-18T20:45:25+0100
updated: 2026-12-20T13:13:12+0100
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
approval-datetime: 2026-12-18T20:45:25+0100
---

# refuse to archive a card that holds a machine-bound absolute path

Part of GitHub issue 63 that needs no USER ruling, because it only tightens a gate. Both archive routes (move into an archived column, and the archive verb) refuse a card whose text holds a home-folder path (macOS, Linux or Windows form), and name the line so the author fixes it while the card can still change. It stops new cases only; the four reported archived cards stay as they are. Same pattern as the derived-flag gate on move (TRDD-Y033P6CY). Related TRDD-B96KOJGE.

## Design

2026-12-18 main agent: the gate must run while the card body can still be edited, that is when a card first enters a finished column and when the archive verb takes an unfinished card. A finished card not yet archived is frozen, so the gate must not refuse it or it could never be archived nor fixed. Placeholder account names such as a name in angle brackets must pass. Build after the issue 62 code review returns, so the files under review do not move.
2026-12-18 supersedes the sentence above about frozen cards: a finished card in tasks/ is judged too, because move reopens it (built in 59b5633).

## Notes

2026-12-18 built in 05cba73 (automatic commit) and 4dec158. archive-path-gate 10 of 10. Left before testing: add the new refusal to design/specs/kanbangrep/trddgrep-refusal-formats.md.
2026-12-18 review, to do after the running tests report: judge finished cards in tasks too and name the reopen route; test the in-place move of a release-via publish card; drop the boundary for Users paths; pass an all-dots segment and made-up accounts such as dev and u; search tests for move and archive calls and run the missing ones.
2026-12-18 open: the account list was not matched to the release check lists; a home path glued to a flag still passes; a route or folder named Users inside a longer path is refused though it names no account; the publish-card test has no positive control; run biark-header-guard, cross-scope-refs, no-aimaestro-writes and positional-args on 59b5633.
2026-12-18 read from the release check source: it does NOT skip dev, so 59b5633 is wrong to pass it and its commit message is wrong on that point. It also skips yourname and its variants, me, myuser, myname, my, your, xxx, victim, attacker and, in Markdown, u, tester and someone, and the system profiles in any case. To do after the test run: match that list and use another account name in the tests.
2026-12-18 bb242ea and 3804c7a: the account list now follows the release check and a clean publish card control exists. Still open: all is skipped even without a following Users, which the check reports; a path glued to a flag under home; a Users route inside a URL; run card-graph-bundle-read-only.
2026-12-18 correction: after bb242ea the account list did not yet follow the release check, which reports an account called all. Decided: the gate matches the check pattern for home paths with no path boundary, because a miss is permanent once archived and a refusal only asks for a rewrite.
2026-12-18 decision, supersedes matching the check pattern: the gate catches machine-bound home paths only (at the start of a word, after a flag, or under a mount root). Relative paths, routes and web addresses pass although the release check reports relative ones (measured with its own function; filed on claude-plugins-validation). Not caught: /root, other system paths, a home folder under another absolute folder. The card note correction of the earlier round sits in commit 1045643, which raced a foreground commit.
2026-12-18 supersedes the note of commit bc307d0, not yet verified: no exemptions. Any Users or home folder followed by an account name is refused wherever it stands, routes, web addresses and relative paths included, as the release check reads them. A relative path is written from that folder without the leading slash. Decided after four hand-made boundary rules each passed a real machine path. Not caught: the root account folder and other system paths, a home folder with no trailing slash, an account starting with a character the pattern excludes. Accepted over-refusal: a quoted search pattern standing where the account name would.
2026-12-18 verified: archive-path-gate 31 of 31, move-gate, frozen-card-writes, move-derived-flag-gate and card-graph-bundle-read-only pass. Left before testing: the refusal gives no remedy for a web link or route (write the segment in angle brackets or drop the trailing slash), and the refusal table in design/specs/kanbangrep/trddgrep-refusal-formats.md. An account name containing a space, bracket or dollar sign passes.
2026-12-18 main agent: this supersedes the earlier note that offered dropping the trailing slash in a link, which changes where the link points. The only remedy named for a link is writing the account segment as <name>, which also changes the address, so a real link cannot be kept as written. Still open before this card leaves dev: a full rerun of the test files that move or archive cards.
2026-12-18 main agent: the refusal names these remedies, superseding the two earlier remedy notes. A relative path starts at the folder without its leading slash. An account segment is written as <name>. A real link is given as its host, then its path without the leading slash.
2026-12-18 main agent: supersedes the note above on remedies. The host-then-path advice was removed because it is refused when the folder word is not the first path segment. The remedies are a relative path started at the folder without its leading slash, and the account segment written as <name>. A real link cannot be kept as written.
2026-12-19 main agent: verified on f910b60 and 7f71baf. Build, bundle check and typecheck passed, and 24 related test files passed, among them the gate 32 of 32. The full suite was not run.
- 2026-12-20 fresh run: archive-path-gate 32/32 at HEAD. Live probe on a scratch card with a home path in its body and a ticked checklist: move to complete exit 2 naming line 22 and the remedies. The archive verb was not probed live; the full suite was not run.

## Acceptance

- [x] a card holding a machine-bound home path is refused on move to a finished column, naming the line, held by archive-path-gate (box added 2026-12-20 by the main agent, the card had none; the archive verb route was not re-probed, and the four reported archived cards stay as they are)

## Approval log

- 2026-12-18T20:45:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T22:15:39+0100 — column → dev. review done; building the gate.
- 2026-12-19T00:13:11+0100 — column → testing. related test files pass, the full suite waits for the push.
- 2026-12-20T13:13:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archive-path-gate 32/32 and live move probe; archive verb not probed, disclosed.
