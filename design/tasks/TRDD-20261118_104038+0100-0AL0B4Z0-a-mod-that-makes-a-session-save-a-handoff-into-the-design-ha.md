---
trdd-id: 0AL0B4Z0
title: A mod that makes a session save a handoff into the design handoffs folder before every compaction
column: dev
status: tasked
created: 2026-11-18T10:40:38+0100
updated: 2026-11-18T11:44:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:40:38+0100
implementation-commits: [2966de0]
---

# A mod that makes a session save a handoff into the design handoffs folder before every compaction

## Order

USER, 2026-11-18 (verbatim): "also add a new subfolder to the design folder: ./design/handoffs/ . All handoffs must go there. ask the mods-expert-developer agrnt to create a mod that enforce the saving of an handoff before every compacting in that folder."

The folder and its rule are the TRDD minted with this one. Builder: the mods-expert-developer agent.

## Constraints that hold for every mod of this plugin

- No MCP server (USER, 2026-11-03); native mod functions are preferred.
- Every function of the mod has an on/off switch; the mod has a debug-log switch, and its log lines are redacted from secrets.
- The plugin is self-contained: nothing of ai-maestro or of the janitor is read or called (USER, 2026-11-10).
- The folder is `<project>/design/handoffs/`, with the project rule of the drafts mod (`draftsFolder` in `hooks/requirements-drafts/logic.ts`): the home folder and a filesystem root are no project.
- A handoff is sanitized from secrets before it is written.
- The mod is not wired into `hooks/hooks.json` while the port of the mods is not enabled (TRDD-SODNXZNY).

## Open, for the design consult with the builder

- What "enforce" can mean with the mod API: whether an event before a compaction exists, whether it can refuse or delay the compaction, and what happens on an automatic compaction where nobody can answer.
- Who writes the handoff: the model in a turn (tokens) or the mod from facts on disk (the TRDDs in work, the last commits, the open questions).
- The name and the form of a handoff file, and what a session does with the newest one when it resumes.

## Acceptance

- [x] The design consult is on this TRDD, with what the mod API allows, read from its documentation and not guessed.
- [ ] No compaction of a session in a project ends without a handoff file of that moment in `design/handoffs/`, shown by a test.
- [ ] The switches and the redacted debug log exist and have tests.

## Approval log

- 2026-11-18T10:40:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T11:23:24+0100 — column → dev by main-agent@3-pillars-tasks-management. Increment 1 (the pure rules) is committed as 2966de0 and the design consult is on this TRDD; the live probes of TRDD-XHHL29MP come before increment 2.

## Design consult (2026-11-18)

SOURCE: a consult of the mods-expert-developer agent on 2026-11-18, from the mods documentation chapters of plugin 0.6.2 and from the type declarations written by Claude Code 2.1.317 (2.1.327 is installed); nothing was run live. The main session read the agent's report whole (it stays on the authoring machine, in the gitignored reports folder) and none of those sources itself. THE EVENT: `session.compact` fires before a compaction, with `e.trigger` (`manual`, `auto`, `plugin`, `precompute`), `e.agentId` (absent for the main conversation), `e.instructions` and `e.messages`; a hook answers `{ skip: reason }` to refuse, or calls `next(e)`, also with changed instructions or messages; `next` resolves to the compacted messages or to `{ skip }`. `/clear` is no compaction: it fires `session.end` with the reason `clear`, which cannot be refused, and all its hooks share 1.5 s. No answer delays a compaction; a hook has 10 s of its own time. A hook that throws or times out before `next` is skipped by the engine and the compaction goes on.
NOT STATED IN ANY SOURCE the agent read, each one a probe of TRDD-XHHL29MP or a question: (1) what a mod's skip does to an automatic compaction at the context limit (of the settings hook the hooks reference says the request can fail); (2) whether the compaction after a precompute fires the event again; (3) that `$.fs.write` creates missing folders (only the type declarations say so); (4) the order of a settings PreCompact hook against the hooks of mods; (5) whether the handle of a message is the same in two dispatches; (6) whether the event fires in `-p` runs and on Desktop, and whether a process call works on Desktop; (7) whether the hook of an installed mod runs at all where the built-in guard loads (managed settings); (8) what a mod hook on a `classic.*` event may return.
WHAT ENFORCE CAN MEAN, five designs: (A) the mod writes the handoff itself from facts on disk inside the hook, before `next`: no model tokens, works with nobody at the keyboard. (B) the mod refuses the compaction until the model has written a handoff: one extra turn on the full context before each compaction, and it fails for an automatic compaction, which fires in the middle of a turn. (C) the mod asks for a handoff after the compaction: written from the summary, so not before the compaction as the order says. (D) design A plus the summary of the compaction added to the file after `next`: no extra tokens, but text of the conversation lands in a pushed folder, masked for secret shapes only. (E) a settings PreCompact shell hook: not native, no switch. RECOMMENDED by the agent and TAKEN AS THE DEFAULT by the main session, not by the USER: design A.
DEFAULTS of design A, each one constant or one function of `hooks/handoffs/logic.ts`: D1 the folder `design/handoffs/` of the project; D2 the project rule of the drafts mod; D3 no project means no handoff, and the compaction goes on with a log line; D4 every trigger gets a handoff, a precompute too (`NO_HANDOFF_TRIGGERS` is empty); D5 a subagent's own compaction gets none; D6 when the write fails only the person's own `/compact` is skipped, every other trigger goes on with a log line (`SKIP_WHEN_UNSAVED`); D7 the name is the local time with its offset and 12 hex characters of the key; D8 one handoff per compaction, the key built from the session id, the message count and the handle of the last message, and only a file that ends with the end line counts; D9 the text points only: TRDD id and file, commit short hash and subject, no title, column, state, absolute path or author; D10 in work means the columns verify_assumptions, plan, dispatch, dev, testing, ai_review and human_review of `design/tasks`; D11 the last 10 commits; D12 each commit subject is redacted with the redactor of the drafts mod, and the log line and the skip reason are masked; D13 the skip reason is cut to 300 code points.
OPEN FOR THE USER, nothing of it built: (Q1) the design itself. Design A enforces that a file exists; that file holds only what can be computed again after the compaction (the work columns of the board and the last commits), not an account of what the session was doing. The other ways are B (the model writes it: tokens, and it fails unattended), D (the summary is added to the file), or a summary made out of process from the transcript. (Q2) D10 leaves out `todo` and `blocked`: on this board a handoff would not name TRDD-WYTB5TM5 or TRDD-DLD9SKY0. (Q3) each compaction leaves one untracked file with a session id in a folder that is pushed; who commits or prunes these files is not decided. (Q4) acceptance box 2 of this TRDD cannot hold without conditions: a hook that fails is skipped by the engine, an automatic compaction goes on after a failed write (D6), a subagent gets none (D5), and under managed settings the hook may not run. The box needs the USER's ruling or new wording; the main session neither ticks nor rewords it. (Q5) how the session learns of the handoff after the compaction: one sentence added to the instructions of the summarizer, about 40 tokens by the agent's estimate, behind a switch. (Q6) a handoff on `/clear`, which is not in the order. (Q7) whether an automatic compaction is refused too when the write fails. (Q8) whether a handoff is a plain file or a TRDD, which is point 3 of TRDD-X07RDUFF.
INCREMENT 1, commit 2966de0 (2026-11-18), built by the mods-expert-developer agent: `hooks/handoffs/logic.ts` (328 lines) and `hooks/tests/handoffs-logic.test.ts` (367 lines), nothing registered or wired. CHECKED by the main session: both files read whole; the test file run alone on a staged copy, 43 pass, 0 fail. BY THE BUILDER'S REPORT: 40 of 40 mutants of its own choosing killed; tsc passes against the types of 2.1.317. NOTHING WAS EXERCISED LIVE. NEXT: the probes of TRDD-XHHL29MP (dispatched 2026-11-18), then increment 2 (the hook, the catch handler, the switches `handoffs.save` and `handoffs.debug-log`, tests with the kit), then the wiring when TRDD-SODNXZNY allows. Issues met, each a TRDD of its own: TRDD-XHHL29MP, TRDD-QSX4Y1PJ, TRDD-S59MRO4I, TRDD-2L3VCD51. A fault of the brief: it cited `draftsFolder` at lines 1255 to 1295; it is at 1253 to 1293.
WHAT A LIVE RUN SHOWED (2026-11-18, TRDD-XHHL29MP run 1, Claude Code 2.1.327, manual `/compact` only). Holding for increment 1 as built: the hook runs before a manual compaction; `{ skip: reason }` stops it and the reason is shown, so the answer for a manual compaction whose handoff could not be saved works as designed; `$.fs.write` creates the missing folders, so the mod needs no folder-creating step; every message carries a handle, so `compactionIdentity` (session id, message count, last handle) has all three parts. A CONSEQUENCE not written before: a refused `/compact` adds one message, so the next attempt has another identity (count and last handle both differ) and an attempt that saves writes a file of its own; in this run the two refusals and the attempt after them were not taken for one (three attempts in one manual session; no other case was seen). STILL UNVERIFIED: everything about `precompute` and about an automatic compaction (whether the hook runs, whether one compaction fires the event twice, what `{ skip }` does at the context limit), a subagent's compaction, and a write failure. The wiring (increment 2) is to be built on the manual path as seen and must mark the automatic and precompute paths as not shown by a run.
INCREMENT 2 DISPATCHED on 2026-11-18 to the mods-expert-developer agent (the model override sonnet was requested; the model it actually ran on is to be taken from its report), brief `docs_dev/briefs/0AL0B4Z0-handoffs-inc2-brief.md` (gitignored; a scratch copy of what this TRDD holds): `hooks/handoffs/register.ts` with one `session.compact` hook and a catch handler, the registration in `hooks/index.ts`, the switches `handoffs.save` and `handoffs.debug-log`, and one new test file `hooks/tests/handoffs.test.ts` with one test per branch. Built on design A as increment 1 has it, which is a reversible default and not a ruling of the USER: the open points of this section stay open. Limits of the brief: no `modules` line in `hooks/hooks.json` (the live load waits for the USER), tests on a staged copy only, no probe tool, no git, the git call inside the hook with a timeout and a degrade path, a skip only for the trigger `manual`, everything written is redacted. Not yet seen: the result.
ADDED BY MESSAGE to the builder of increment 2 after the dispatch (2026-11-18): the step of the hook that lists `design/tasks` and reads the `column:` of each file is to be bounded (only the frontmatter head of each file, a cap on the files read and on the time, constants in `logic.ts` with a test), a hit cap still writes the handoff with a line that says the list is partial, and the measured time of that step on a folder of 200 files is to be in the report. Reason: the hook runs before every compaction and this board has well over a hundred TRDD files.
