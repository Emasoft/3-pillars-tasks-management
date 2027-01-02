# 0AL0B4Z0 increment 3: builder's own state (scratch; read first after a compaction)

Brief: <workspace>/3-pillars-tasks-management/docs_dev/briefs/0AL0B4Z0-handoffs-inc3-brief.md (read whole again after a compaction). Tools: tldr read, fastedit write, no git, no probe, single test files via scripts_dev/hooks-test-one.sh. Return line: [DONE/FAILED] 0AL0B4Z0 increment 3 - <one line>. Report: <path>. Max 2 lines.
Main session clarified: writes of hooks-test-one.sh and typecheck-hooks.mjs are no breach.
A PreToolUse hook asked for /janitor-write-handoff: NOT run (brief: no live handoff save; subagent).

## Runs so far (all seen by me)
- BASELINE unchanged tree: requirements-drafts exit 0 (50 pass) reports_dev/main-verify/hooks-tests-20261118_135903+0100/; handoffs exit 0 (29 pass) ...135916+0100/; handoffs-logic exit 0 (62 pass) ...135923+0100/.
- AFTER ITEM 3 only: requirements-drafts exit 0 (50 pass) ...140423+0100/; handoffs exit 0 (29 pass) ...140427+0100/.
- ITEM 1 RED run (tests added, wiring unfixed): handoffs exit 1, 30 pass 1 fail, ...140627+0100/: 'a dispatch that goes through without a save ends the pending compaction...' Expected 2 Received 1 (one file on disk = written over).

## DONE in the tree
- Item 3: new hooks/real-path.ts (exported realPathOf); both copies deleted; imports added in handoffs/register.ts and requirements-drafts/register.ts.
- Item 1: tests A and B inserted in handoffs.test.ts (describe 'refused further down', before 'a pending handoff that is gone'); logic.ts afterUnsavedDispatch(last, refusedBelow); register.ts catch branch: session id read BEFORE next(e), mark cleared when result not refused. NOT yet re-run green.
- Item 2 code: logic.ts gitHeadArgs(), headSaysNoCommit(exitCode, stdout); register.ts lastCommits makes second call after failed log; GIT_TIMEOUT_MS doc updated. Tests NOT yet written.
- Item 5: comment over compactionRefused rewritten (logic.ts).
- SavedHandoff.refused doc extended.

## TODO
1. handoffs.test.ts: World.gitHead field (default ran(0, sha)), process.run stub answers by argv[1]==='rev-parse'; assert both calls in test 'a git that exits with a failure'; new test no-commit-yet (log 128 + head exit 1 empty -> 'The repository has no commit.', debug line 'commits listed: 0'); new test failed-git stays unread for head answers 128 / exit 1 with output / exit 2 / deny.
2. Item 4: rewrite test at 'with handoffs.debug-log on a saved handoff raises one masked line' -> git stderr with HOME path + GITHUB token, assert two masked lines in ui.log (sink debug) AND in LOG file, dataWrites [LOG, LOG], no HOME/token anywhere; rename test.
3. handoffs-logic.test.ts: tests for afterUnsavedDispatch, gitHeadArgs, headSaysNoCommit (add imports).
4. Run handoffs.test.ts, handoffs-logic.test.ts, requirements-drafts.test.ts singly; type-check (command in brief, output to <workspace>/3-pillars-tasks-management/reports_dev/mods-expert-developer-agent/0AL0B4Z0-inc3/typecheck.txt).
5. Mutants on scratch copies under R/tests_dev/ (parameterised copy of the test script kept in <workspace>/3-pillars-tasks-management/reports_dev/mods-expert-developer-agent/0AL0B4Z0-inc3; never edit R/hooks for a mutant; delete nothing): M1 no clearing; M2 clear even when refused below; M3 no second git call; M4 any non-zero head exit = no commit; M5 drop stdout check; M6 masking (double mask: handoffLogLine + logEvent; single mutant may survive: report); logic mutants.
6. Advisor call before declaring done. Then report to <workspace>/3-pillars-tasks-management/reports_dev/mods-expert-developer-agent/<date +%Y%m%d_%H%M%S%z>-0AL0B4Z0-handoffs-inc3.md.

## Issues for TRDDs (collected)
- register.ts header (~l.14-16) and hook tail comment (~l.325) and tests/handoffs.test.ts comment before describe 'refused further down' (~l.570) still say next(e)->skip is READ in types, not shown by a run; register.ts header + inWorkOf comment say ranged read not shown by a run (TRDD-XHHL29MP (a),(b) recorded both). Not in the 5 items, left unchanged.
- Other paths let a compaction through without a save and do NOT clear the pending mark: the .catch handler (register.ts end), the switch-off path (isOn SAVE false), no-project outcome. Also: lastSaved.set happens AFTER the debug lines loop, so a debugLine that throws after a successful save leaves the memory stale.
- Docs disagree: API chapter 'Reach files, processes, and the network' gives $.fs.list entries as { name, kind, size, isLink }; generated types 2.1.327 (FsEntry, index.d.ts 5870-5900) add mtimeMs.
- fastedit strips a trailing blank line of a snippet: no blank line between new test B and the next test in handoffs.test.ts (cosmetic).
- check-mod.sh of the quickstart skill NOT run: it would run the whole suite and needs a modules line; the brief forbids both.
- Agent definition asks mutants in a temp dir outside the project, removed after; brief forbids writes outside R and deletions: mutants kept under R/tests_dev/.
- 'fastedit diff --base all' shows older committed edits too (24h backups), not only this increment.
- fastedit keeps its backups under ~/.fastedit/backups (the tool's own writes in the home folder).

## Design answer (decided)
Docs: parallel reads inside one hook: not in the docs (API chapter, reference Limits: only per-call limits; types HookBudget: clock stops while a $ call is in flight). Listing: API chapter says { name, kind, size, isLink }; types say also mtimeMs (size and mtimeMs for a regular file, 0 otherwise). Cheaper way: no index/search call in $.fs (reference 'Mods API methods': read, write, list, exists, stat, ancestors); one $.process.run is the only way to cut the number of calls.
PROPOSE ONE: one process call 'git grep --no-index -l -E ^column:[[:space:]]*(work columns)[[:space:]]*$ -- design/tasks' as a FILTER, then the ranged head read + inWorkPointer only for hits that are regular TRDD files of the listing; fallback to today's bounded reading when the call fails/rejects; flags unverified (no git allowed here). Probe must measure: time in the session.compact hook on the 346-file copy under load, >=3 dispatches, beside the current pattern; exit code for no match (expected 1, unverified); isStdoutTruncated; same set as reading every head; untracked/ignored files; CRLF; Windows.
