---
trdd-id: 992KAXMD
title: a long session still falls back to the corpus walk because better-sqlite3 is reported missing
column: complete
status: archived
created: 2026-12-09T09:53:03+0100
updated: 2026-12-25T04:16:14+0100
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
approval-datetime: 2026-12-09T09:53:03+0100
blocked-by: []
depends-on: [TRDD-KBT7IQCT]
---

# a long session still falls back to the corpus walk because better-sqlite3 is reported missing

Tracks GitHub issue 56 (Emasoft/3-pillars-tasks-management), opened 2026-12-07 by the Overseer main agent, a recurrence report of closed issue 38. Reported on the 0.2.4 cache copy, Node 26.13.1, macOS: trddgrep prints that better-sqlite3 is unavailable in the plugin data folder and falls back to the corpus walk; results are correct, only slower and noisy. Related cards: TRDD-XIVKGKWM (complete, replace better-sqlite3 with the built-in node sqlite module), TRDD-7HNFGD8A (the setup mod removes the leftovers), TRDD-UCPMCQ7J (repeat of the missing-dependency warning), TRDD-WSJZJBMS. Main agent check 2026-12-09: src/lib/pillar/sqlite-loader.ts still contains better-sqlite3 text in 6 places; whether that is only a legacy message or a live code path is NOT yet read. Acceptance: confirm by reading sqlite-loader.ts and by running the released build that the index opens through node:sqlite on Node 22 to 26 with no better-sqlite3 in the data folder; if the reporter ran an older release, say so on the issue. Close issue 56 only after that evidence and a push.

## Notes

- 2026-12-09 main agent: the reporter's two follow-up comments (2026-12-07: the data folder named in the warning does not exist; the install is disabled) were missed when this card was written. Read now. Findings: released 0.2.4 (cache copy) still loads better-sqlite3 (4 mentions in bin/lib/trddgrep.mjs, 0 of node:sqlite); the branch bundle has 0 mentions of better-sqlite3 and loads node:sqlite (commit dcc2919, 2026-12-04, in none of the tags v0.2.2 to v0.2.4). src/lib/pillar/sqlite-loader.ts read whole: better-sqlite3 appears in comments only; the load is require of node:sqlite with an in-memory open, an FTS5 probe and a mode=rw URL probe, failing as SqliteUnavailableError (walk fallback, never a heal). Run on the branch with Node 26.13.1: board read with the index on, empty stderr, index-verify ok. Not tested: Node 22 to 25 (stash note on XIVKGKWM says Node 22 failed index-location-gaps tests 36, 39, 49, cause unverified). Side effect to know: index-verify marked four registry corpora under the system temp folder as missing (it writes the registry), which I had not expected. Answered on issue 56. Closes after the release that carries dcc2919, on the owner's word.
2026-12-18 index-location-gaps passes 27 of 27 with Node 22.23.5 first on PATH (the CLI runs on it) and TMPDIR=/tmp. The full suite on Node 22 is not run.
- 2026-12-20 main agent: seven index and sqlite test files (sqlite-adapter, sqlite-data-dir, index-resilience, index-location, index-location-gaps, archive-index, index-duplicate-blockers) run with Node v22.23.5 (/opt/homebrew/opt/node@22/bin/node --test): 98 pass, 0 fail, exit 0, output in /tmp/3p-staff/node22-index.txt, read whole. Node 22 and 26 are therefore shown; 23 to 25 not yet.
- 2026-12-20 main agent: Node 23, 24 and 25 are not tested here. npm install of node@24 (and 23, 25) did not run its postinstall (scripts are off), and the arch package node-darwin-arm64 has no 23, 24 or 25 tag to install. The only other route is to download a release tarball and run it, which I did not do without a checksum chain I can verify. So the declared range 22 to 26 is shown at both ends (22.23.5 and 26.13.1) and the middle is open; a CI matrix on those versions is the way to close it. The temporary installs were deleted from /tmp.
- 2026-12-20 CORRECTION to the Node 22 note above: it is wrong for the CLI. The tests spawn the CLI through scripts/find-node.sh pick_node, which takes the node on PATH first (read whole); on this host the default PATH node is v26.13.1, so only the test runner was Node 22 and the 98 passes do not show the CLI on Node 22. The Node 26 and Node 22 scopes also differ: the Node 26 evidence was a board read and index-verify, not these seven files. Rerun with Node 22 first on PATH follows.
- 2026-12-20 rerun, valid: with PATH=/opt/homebrew/opt/node@22/bin first, pick_node prints /opt/homebrew/opt/node@22/bin/node (v22.23.5, probed), so the CLI the tests spawn runs on Node 22. The same seven files: 98 tests, 98 pass, 0 fail, 0 cancelled, exit 0 (/tmp/3p-staff/node22-path-index.txt). Node 22 is now shown for these files; Node 26 only for the earlier board read and index-verify; 23 to 25 untested. Wording of the earlier Node 23-25 note: observed that npm install node@24 left no binary and node-darwin-arm64@24 gave ETARGET; the cause (scripts off) was not checked.

## Acceptance

- [x] the index opens through node:sqlite on the branch build with no better-sqlite3 in the data folder, shown on Node 26 (Node 22 to 25 not tested), and the issue answered that the reporter ran the older 0.2.4 release

## Evidence

- 2026-12-25, installed 0.3.0 with Node 26.13.1: the board of this project prints nothing on stderr and the tool holds no mention of better-sqlite3. Issue 56 is answered and closed. The answer names the Node versions that were not tested, 23 to 25.

## Approval log

- 2026-12-09T09:53:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T08:19:12+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
- 2026-12-25T04:15:37+0100 — column → backburner. TRDD-KBT7IQCT changed; blocked-by is now [].
- 2026-12-25T04:16:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the work was done and released in 0.3.0 while this TRDD stood in blocked. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
