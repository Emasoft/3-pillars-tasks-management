# requirements-converter: increments 2 to 6 and the wiring (TRDD-WYTB5TM5)

Nothing is committed by me. Markers: [ran] = run by me with its output read, [read] = read by me, [inferred] = not run.

## What changed, file by file

- `hooks/requirements-converter/logic.ts` (pure): the draft parser (`parseDraft`), the context of up to 3 earlier drafts of the same session (`earlierDraftIds`, `contextOf`), the Haiku requests (`extractionAsk`, `mergeAsk`, `EXTRACTION_SYSTEM` with the USER's orders one per line, `MERGE_SYSTEM`) and the merge reply (`parseMerge`), the readers of prrdgrep (`readRuleList`, `readAddRow`, `findAdded`, `ruleByNumber`, `bumpedId`, `isLaterVersion`, `lineOf`, `prrdgrepShowPathCall`), the one-edit merge (`mergeEditCall`), the profile (`DEFAULT_PROFILE = 'local-decision'`, `isProfileName`, `--profile` in `ruleCheckCall`), the ping (`pingCall`; `--no-call` on any profile but local-decision), `isNoAnswer` (3, 5, 124, and 1 with "does not accept profile" or "unknown profile"), the step planner (`nextStep`), the moves `recheck` and `toPerson`, `settleVerdict` (an earlier version of a silver rule waits for a person), `draftStatus`, `statusLine`, `stoppedLine`, `toastLine`, and 3 more reasons in `UNCERTAIN_WHYS` (silver-rule, rule-changed, redacted-rule).
- `hooks/requirements-converter/register.ts` (new): two switches, `requirements-converter.auto` and `.by-hand`, both off by default and `mainAgentOnly`, plus the debug log. `/requirements-convert on|off|status|pending|<draft-id>|profile [<name>]`: on, off and profile are refused unless the person typed them. A queue per session and a lease per draft in `$.store`. A resume at session start (after 10 s, only while auto is on). A ping once per session start before the queued run takes a draft; the person's command pings each time. Writes go through `bin/prrdgrep` with `--user` only for a decided outcome. The record is `<draft-id>.conversion.json` beside the draft.
- `hooks/requirements-drafts/register.ts`: after a save, one call `draftSaved($, folder.dir, id, redacted.text)`; it throws nothing.
- `hooks/index.ts`: the converter starts after the drafts mod and registers after it. It was wired before the last step because the kit loads only `index.ts`.
- `hooks/tests/converter.test.ts` (new, 31 kit tests), `hooks/tests/converter-steps-logic.test.ts` (new, 25), `hooks/tests/converter-logic.test.ts` (the rule-check argv now carries `--profile`; 1 test added, 39 now), `hooks/tests/switches.test.ts` (names the new mod in the pane order).
- `tests/converter-prrdgrep.test.mjs` (new): the real `bin/prrdgrep` on a scratch PRRD in a temp folder, with the argument lists the converter builds (logic.ts built with esbuild).
- `reports_dev/mods-expert-developer-agent/converter-readme.md`: the README part and the new wording of line 126. README.md itself was not touched.
- On the main agent's order (design-guard): `hooks/design-guard/logic.ts:1410` and `register.ts:458` respelled (committed by the main agent as 448f075e). Round 4, also on its order: `CONVERTER_WORDS` in `hooks/design-guard/logic.ts` marks a nested claude session that names the converter, so the write guard refuses it for a subagent.

## The main agent's rulings, as built

1. Ping: the real `classify ping` on local-decision, `--no-call` on any other profile. It is asked once per session start before the queued run takes a draft. With no answer, no draft is taken and nothing is counted, and one line and one toast come at most once per session. The person's command pings each time.
2. Exits: 3, 5, 124 and 1-with-a-refused-profile are "no answer". The draft stops before any write and the queued run stops. Any other exit is a failure of its own, and the line names the exit code. After a good ping, both count as an attempt; the refund of attempts that I had built first was removed.
3. Real write path: `tests/converter-prrdgrep.test.mjs` [ran] 1 pass. The steps: add with `--user --porcelain --meta source-draft --meta last-draft -- text`; the double add is refused; without `--user` exit 2; a text that looks like an option stays rule text; `show --path`, then the one `edit <id> --user --expect --replace` (G1.1 becomes G1.2, `last-draft` set, `created` kept, `updated` stamped); the same edit again is refused; `lint` exit 0. The option lists match `src/lib/pillar/verb-options.ts` [read].
4. README: written to `converter-readme.md`.
5. U3 ("two different requests per comparison"): `rule-check` asks two questions per rule, the relation (duplicate, updated_version or new) and the contradiction. `--max_questions_per_request 1` is refused for the whole run. With `2`, each request holds one rule, but the default profile allows 8 requests per call, so a PRRD of more than 8 rules is refused. What I built is one rule-check call per candidate, with all the rules of that moment in one request, which llm-ext packs. Duplicate and version are answered together in one question per pair, not in two requests. The box stays open for the USER.
6. The "jss case" fixture: not found in this repository, in the llm-externalizer references or in the mods-expert-developer cards.
7. The USER's draft of 2026-12-25 in `design/requirements-drafts/`: not touched.

## Checks [ran], all after the last code edit

- Single test files: converter.test.ts 31 pass 0 fail; converter-steps-logic 25/0; converter-logic 39/0; requirements-drafts 51/0; switches 33/0; debug-log 22/0; design-guard-logic 66/0 and design-guard 44/0 (run after the respelling); tests/converter-prrdgrep.test.mjs 1/0.
- typecheck:hooks: 0 errors, 57 of 57 hooks files checked.
- `claude plugin validate <repo>`: exit 0, "Validation passed with warnings". The warnings were there before this work: the `cpv` field, CLAUDE.md at the root, 9 directory warnings.
- Mutation checks (`conv/mutate.mjs`, one scratch copy in a temp folder each, removed afterwards): 11 of 11 killed. Every non-zero exit read as no answer; the remote ping without `--no-call`; the profile name not checked; the silver earlier version merged; a stored verdict written without a new check; the merge edit taking unread text; a cut draft sent; the queued run without the ping; the model naming the profile; a second add after a crash; another session's lease ignored.
- Live trial (`conv/live.mjs`, 6 `claude -p --model haiku` sessions on Claude Code 2.1.358, a throwaway plugin copy, a scratch project under `reports_dev`, Haiku cost about 0.00011 USD, no classifier call):
  - `on` from `-p` was accepted as the person.
  - The real llm-ext ping on local-decision ended with exit 5: no draft was taken, and the line was shown.
  - With a stand-in llm-ext on PATH (ping ok, rule-check exit 5), real Haiku split "the login button must be green and its label must say Sign in" into 2 rules and left out the small talk and the rebuild order. The first rule was written by the real prrdgrep as G1.1, with `source-draft`, `last-draft`, `created` and `updated`, because that PRRD had no rule, so no check ran. The second stopped on the check's exit 5: the attempt was counted and the candidate stayed pending.
  - A small-talk draft gave no rule.
  - `status`, then `off`. Both switches are off again.
  - The plugin copy went to the project `.trashcan`; the run logs are in `conv/live/runs/`.
- `check-mod.sh`: not run, because it runs `claude plugin test` on the whole plugin, which the brief forbids.

## Round 3 (the main agent's review of 2026-12-27), after the report above

Fixed in `register.ts`, with `logic.ts` changed for item 5:
1. A draft is converted by one run at a time in a session. A module set keyed by session, drafts folder and draft id is checked and set with no await in between. A second run of the same draft answers "is being converted in this session already; this run changed nothing" and takes no lease.
2. The PRRD is looked for before the record is read or an attempt counted. No PRRD is now a Stop, so the line says how the draft is tried again.
3. The comment above `check()` now names exactly the "no answer" exits: 3, 5, 124, and 1 with a refused profile.
4. The `argumentHint` names `profile [<name>]`.
5. `stoppedLine(draft, why, retry)` says the next session start only while the record waits and auto is on, and the command only while by-hand is on (`retryOf`). If that cannot be read, it names neither.
6. `drain()` returns at once on an empty queue, and its run awaits once before its `try`, so `draining.set` always comes before the `finally`.
7. `takeLease` reads the lease back after the write. `dropLease` deletes only a lease this session holds. The gap left is said in the comment: `$.store` has no compare-and-set, so two sessions can both read back their own write. prrdgrep's double-add refusal and the record are what hold then.

Also: the test comment of "three runs that fail" was corrected. The README text (`converter-readme.md`) now says that turning the converter on is what allows the writes with `--user`, and that this is still open with the project's owner. It says who can turn the converter on in one sentence, that a draft is converted by one run at a time, and that a missing PRRD uses up no attempt.

New kit tests:
- a command and `pending` while the queue extracts the same draft: 1 extraction, 1 rule, 1 add;
- a start with nothing waiting, then a draft saved and converted;
- a lease taken by another session between the write and the read-back;
- a takeover in the middle of a run, where the other lease stays;
- no PRRD: no record written by hand, and 4 session starts with attempts still 0;
- a run that died in the middle of a merge: once with the rule already at G2.2 naming this draft (nothing written again), once with the rule changed by somebody else (it waits for a person).

Runs [ran], after the last code edit: converter.test.ts 37 pass 0 fail. In its first run one test hit the 60 s kit timeout: the whole file took 208 s against about 80 s before, and a neighbouring test took 12.5 s. The script ran the file once more alone, and all 37 passed; that test took 1.1 s. converter-steps-logic 25/0, converter-logic 39/0, typecheck:hooks 0 errors.

Two more runs of converter.test.ts alone [ran]: 37 pass 0 fail each (58 s and 47 s for the whole file), with that test at 1.15 s and 1.05 s. That test makes no mock-clock wait: a command, then the lease, the listing and the record, all stubs that answer at once. The one 63 s run is unexplained and was not seen again in three reruns (the file took 208 s in that run). tests/converter-prrdgrep.test.mjs [ran] after this round's edits: 1 pass 0 fail. It needs no plugin copy (it builds logic.ts into a temp file and runs the repository's bin/prrdgrep).

Not done this round: mutation checks of the new guards and any live session. Both need a copy of the plugin's file set, which the main agent forbade while the disk is nearly full (20 GB free).

The question about subagents [read, not run]. `CommandRunInput` carries `command`, `args`, `origin` and `presentation`, and no `agentId`, so the `command.run` hook cannot tell which agent caused a run. A subagent cannot type a slash command. UNVERIFIED from here on, by the tool descriptions only (I read neither plugin's source): it has the tools of plugins that run one "as if the person had typed it", `mcp__mods-expert-developer-plugin__run` and `mcp__ai-maestro-janitor__run`, both in this subagent's tool list, and either should be able to queue `/requirements-convert <id>`, which then runs once the session is idle. What `origin` such a run carries depends on how that plugin starts it; I did not read either plugin. A `$.command.run` call reads `{ kind: 'plugin' }`, and `byOf` takes that for the agent, so `on`, `off` and `profile` are refused. `<id>` and `pending` are gated by the by-hand switch only, so they would convert. If such a tool stamps the run as the person's (`composer`), `on`, `off` and `profile` would pass too. The design guard sees only the tool call `mcp__…__run` with its arguments. It does not see the PRRD writes the converter then makes, because a mod's `$.process.run` goes through no `tool.call`. Whether that tool call reads as a write by `readCall` was not run. Nothing is built for this yet.
## Round 4 (the main agent's orders of 2026-12-27)

- A conversion by name (`/requirements-convert <draft-id>` or `pending`) is taken from the person alone (`byOf(...) === 'person'`). Any other origin gets one plain sentence before anything is read, pinged or sent. `status` stays open to every origin. Kit test: origin `plugin` for an id and for `pending`, and `task-notification`, make no ping, no extraction and no write, and get the refusal.
- On the main agent's order, in `hooks/design-guard/logic.ts`, `CONVERTER_WORDS` (`/requirements-convert/i`) marks a nested claude session whose text names the converter's command or its switch ids. A subagent's such session is refused, as one that names the cards is. Tests: one logic test in design-guard-logic.test.ts, and one kit test in design-guard.test.ts (a subagent is refused, a harmless nested session passes, the main agent passes). It is a match on the text and not a block: a script file, a variable or a name split in two gets past it, and a subagent's nested session that only mentions the converter is refused too (accepted, as ordered).
- To keep the design-guard tests green, the converter's session start no longer asks for the session id. Their tool-hint tests count the session-id calls, and two failed when the start asked it. The start now forgets the ping answer of every session served here (`pinged.clear()`), so another session served here pays at most one more free ping. This is a trade-off I chose to keep another file's count of calls, not asked of the main agent: a session whose classifier was down is asked again after any other session starts. No test covers several sessions sharing the ping cache. The main agent decided that it stays: one extra free ping per open session after a switch is acceptable.
- The README text and the code comment carry the main agent's words: "In a session only a person starts a conversion by command. A main agent can start one in a nested claude session; a subagent's is refused by the write guard when its text names the converter." The README also says that two sessions starting on one draft at the same instant can both convert it, and then two rules that say the same in other words are possible.
- The timeout of round 3 is unexplained and was not seen again in three reruns.

In-place mutation checks [ran] (`conv/mutate-inplace.mjs`, no copy: each mutant edits the file in place, runs one test file, puts it back and compares SHA-256). 7 of 7 killed, every file restored byte-identical:
- the converting set
- the PRRD looked for first
- the lease read-back
- dropLease by holder
- the early return of drain with its await
- a conversion by name only from the person
- `CONVERTER_WORDS` in design-guard

Final runs [ran], after the last edit, one file at a time: typecheck:hooks 0 errors (57 of 57 files); converter 38/0; converter-steps-logic 25/0; converter-logic 39/0; requirements-drafts 51/0; switches 33/0; design-guard-logic 67/0; design-guard 45/0.
Mutants run again after the last edit, with the names of the failing tests (`conv/mutate-inplace-out2.txt`) [ran]. Each mutant was killed by the test aimed at it, on an assertion; every file was restored byte-identical. The drain mutant failed on the test's own wait ("timed out waiting until the draft saved later is converted"). The dropLease mutant also hit a kit 60 s timeout in an unrelated test (case 3), beside its own assertion failure in the takeover test. tests/converter-prrdgrep.test.mjs [ran] after round 4: 1 pass 0 fail, against the working tree's prrdgrep.
## Not done, or waiting

- The check against a real classifier: never seen live. No free classifier runs here, and no paid call is allowed.
- The Desktop surface: not tried (`$.process` is "CLI only" by the types).
- Increment 5, a review pane where a person settles a doubt: not built. A doubt is only told in a line and in `status`.
- Increment 8, the conversation order of the context: not built. The context is in the order the drafts were saved, because a draft does not store the place of its message.
- U1 to U9 rest on the defaults of the consult. On top of them come the main agent's rulings of 2026-12-27: off by default, `--user`, local-decision, the ping.

## Issues met

- A tokensaver mod in the session cut two `tldr` outputs in the middle. I read the missing ranges again.
- jev-auto-allow refused a heredoc that held the word "rm" in a test string, and the git safety guard refused `rm -rf` inside `reports_dev`. I changed the string, and used the janitor's safe-delete for the copy.
- The test that needs three runs to fail now fails on an unreadable reply from Haiku, not on a missing llm-ext: a stop after a good ping counts, and a failed ping counts nothing.
