# TRDD-WLKSICXR: kit test of the permission-mode handlers

New file: `hooks/tests/permission-mode.test.ts` (336 lines). No other file changed; `hooks/permission-mode/register.ts` untouched. Not committed.

## What each test asserts (20 tests, 5 groups)

set_mode (tool.call, register.ts 136-168)
- An allowed mode (acceptEdits, manifest default) is stored: the whole answer text matches, with a 16-hex marker; request line logged to the transcript and the switch log.
- bypassPermissions is refused under the manifest default, with the exact refusal naming `(default, acceptEdits, plan, auto, dontAsk)`; nothing pending (a turn end runs no command).
- With `options: { allowedModes: ['plan', 'bypassPermissions'] }`: acceptEdits refused naming that list, bypassPermissions stored.
- A subagent call is refused, with a refused line; the call is also refused while the switch is off.
- A mode the session already reports is not stored.

tool.check gate (171-197)
- Only the exact marker is asked (`{decision:'ask', reason, plugin}`); ls, marker plus `&& rm`, a leading space, a double space and a wrong nonce all get the core verdict unchanged. A core ask also becomes the mod's ask.
- A core deny on the marker stands and is logged (markerVerdictLine); the request stays pending.
- No approver: the marker `$.tool.call` drops the request (nobody can be asked), and the core verdict stands.
- A subagent's marker call gets no decision, and the request stays.
- Replace: the first marker gets the core verdict, the second is asked.
- After 5 min (clock +300001) the request is dropped as expired; with the switch off it is dropped as switched off.

permission-request (200-215)
- The marker gets `allow` plus `setMode`, `destination: 'session'`, once only; then the dialog and core verdict.
- Other requests reach the dialog unchanged and the request stays: Bash rm, marker plus `; rm`, Write, subagent.
- Switch off: the request reaches the dialog and is dropped; it is not revived when the switch goes on again.

turn-complete (219-244)
- plan: `/plan` runs only at the turn end, once. The switch line waits for UserPromptSubmit to report plan.
- A subagent's turn end runs nothing and counts nothing.
- A marker request lapses at the end of the second main turn.
- Switch off: the request is dropped and no `/plan` runs.

switch log line
- The line comes only after a later main-loop event shows the new mode: a subagent's event does not count, and one line per switch. It goes to the transcript and to `<data>/permission-mode/mode-switches.log` with its time prefix. The HOME in the reason is masked to `~`.
- A switch the session does not show is logged as `NOT applied`.

## Kit facts measured on 2.1.332 (probe tests, since removed)
- `$.tool.call` on Bash raises tool.check with `approver` absent, so it reaches only the nobody-can-be-asked drop. The ask branch is reached by `$.tool.check` with `approver: 'person'` (cast: not in ToolCheckArgs), which the kit passes on.
- The module state is fresh in each test. The switch log is written after the hook returns, so the test settles it with `clock.advance(0)` (the debug-log.test.ts idiom).

## Results
- Single-file run, `tests_dev/wlksicxr/run-one.mjs --keep hooks/tests/permission-mode.test.ts`: 20 pass, 0 fail, exit 0 (run twice, the second time after the chmod step was added). `npm run test:hooks` takes no file argument and runs the whole kit suite, which the task forbids, so a scratch runner was used. A diff against `scripts/test-hooks.mjs` shows the same `git ls-files -z --cached --others --exclude-standard` set, the same chmod and the same `claude plugin test <tmp>`. It differs in three ways: it skips every other `*.test.ts(x)`, it can overlay files (`--put`, used only for the mutants), and it uses a scratchpad temp dir. The new file is in that git set, so test:hooks runs it.
- `npm run typecheck:hooks`: exit 0, 0 error lines, 38 of 38 hooks files checked (types 2.1.332 = installed).
- `cspell --config .cspell.json` on the file: 0 issues.
- `claude plugin validate .`: passed with warnings (an unknown `cpv` manifest field, no icon, .DS_Store files); none of them concerns the new file.
- eslint: the config matches no .ts files ("File ignored"), so it does not apply.
- `git ls-files --others --exclude-standard` lists the new file, so `npm run test:hooks` picks it up.
- Not run: the full kit suite and check-mod.sh (by instruction); `tests/test_no_absolute_paths.py` (a test of its own; the file holds no home path and builds every path from HOME of switch-world.ts); jscpd (not installed here; its 5% threshold is repo-wide).

## Mutation check (card box 2)
Copies of register.ts are in `tests_dev/wlksicxr/register.<m>.ts` (gitignored). Each copy was overlaid on hooks/permission-mode/register.ts in a temp copy of the file set (the runner's `--put`); the real file was never edited. Every failure message was read in full (raw logs: `reports_dev/mods-expert-developer-agent/wlk-mut-*.txt`). No copy failed to load or timed out. In six mutants each red test fails on the assertion that targets the removed code. no-tool-call is the exception: every test stops at its first set_mode call with a HooksError, because no handler answers it, so that copy shows only that the tests depend on the handler. The handler's behaviour is pinned by the other assertions while it is present.

| copy | change | result |
|---|---|---|
| control | none | 20 pass, 0 fail |
| no-tool-call | 136-168 removed | 0 pass, 20 fail: every test reports `HooksError: no implementation for tool.call` (set_mode reaches the bottom unanswered) |
| no-tool-check | 171-197 removed | 9 fail (6 gate, 2 turn, 1 switch log): the marker gets core's allow, not the mod's ask |
| no-permission-request | 200-215 removed | 5 fail (3 permission-request, 2 switch log): the marker reaches the dialog, not allow plus setMode |
| no-turn-complete | 219-244 removed | 4 fail (all turn.complete): no `/plan`, no turn count, no drop |
| no-observers | 246-253 removed | 4 fail (already-in-mode, plan, 2 switch log): from stays `unknown`, no switch line |
| loose-check | `!isMarkerCall` dropped at 175 | 2 fail: `ls` and the replaced marker get the mod's ask |
| loose-pr | `!isMarkerCall` dropped at 204 | 1 fail: `rm -rf build` gets allow plus setMode |

## Needs a human
- The kit does not show the engine handing the mod's ask on to classic.PermissionRequest; the two halves are tested apart. A live check is needed: a set_mode call, then the marker Bash call, then the mode switch.
- The ask tests depend on the kit passing `approver` through a query. A later kit that pins it would turn those tests red, loudly.
- Branches no test reaches: the `/plan` failure catch in turn.complete, the `.catch` of set_mode, a failed switch-log write (it goes to the debug log), and the branches of `startPermissionMode` (home not readable, option missing, switch off at start).
