---
trdd-id: XHHL29MP
title: Live probes of the session.compact event are owed before the handoffs mod is wired
column: dev
status: tasked
created: 2026-11-18T11:14:27+0100
updated: 2026-11-18T11:38:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:14:27+0100
---

# Live probes of the session.compact event are owed before the handoffs mod is wired

## Issue

Prerequisite of the wiring of the handoffs mod (TRDD-0AL0B4Z0, increment 1 in commit 2966de0). The whole design rests on behaviour that was only read, never run: one chapter of the mods documentation and the type declarations of Claude Code 2.1.317, while 2.1.327 is installed. By the builder's report of 2026-11-18 no source states the points below.

## Task

One throwaway plugin (not this plugin, so not this plugin's live load) whose `session.compact` hook writes a marker file and a log line, run on the installed build. Each probe is answered with what was seen, saved under `reports_dev/`.

1. Does the hook run before a manual `/compact` and before an automatic compaction, and is the marker file there afterwards.
2. Does returning `{ skip: reason }` stop a manual `/compact`, and is the reason shown.
3. Does `$.fs.write` create the missing folders of its target.
4. Does a `precompute` dispatch occur; does the compaction after it fire the event again; are the session id, the message count and the handle of the last message equal in both (one handoff file or two).
5. On a machine where the built-in guard loads (managed settings): does the hook of an installed mod run at all. Needs such a machine; the USER decides whether it matters.
6. On Desktop: does the event fire, and does a git call through `$.process` work.
7. What a mod's `{ skip }` does to an automatic compaction at the context limit (by the hooks reference a blocked one can fail the request).
DISPATCHED on 2026-11-18 to the mods-expert-developer agent: probes 1 to 4 with a throwaway plugin under the gitignored tests folder, run with the probe tool of the mods-expert-developer plugin in a fresh session, model haiku, at most 6 runs, and a stop when one probe session shows more than 200k tokens (a soft cap: the agent cannot see its own token total, and the earlier builder of the same agent type used 420k subagent tokens); the cost of the first run is to be written into its report. Read by the main session in the probe runner (scripts/probe.py of plugin 0.6.2, lines 5 and 273, found by a search of the file, which was not read whole; line 27 reads the configuration folder of the person, and whether plugins of the user scope still load from it was not read): the session is started with `--setting-sources project` and only the named plugin folders, so the person's installed plugins, the installed drafts mod among them, stay out; that was read, not run. This is not a live load of this plugin. The result is not on this TRDD yet.
STATE on 2026-11-18. The agent built the throwaway plugin (one `session.compact` hook with a catch handler, 153 lines, read whole by the main session; `claude plugin validate` of it passed by the saved output, read whole) and started probe run 1 with seven steps, then ended its turn while the run was pending. The probe tool gives no run id, so RUN 1 IS UNACCOUNTED FOR: not seen, not known to be lost; whether it was still running when run 2 started was not checked. RUN 2 was started by the main session itself with the same plugin and six steps: a one-word prompt, `/compact keep-marker-A`, a one-word prompt, `/compact refuse-probe`, `/compact`, and a prompt that lists and prints the files of `design/handoffs/`; model haiku. The host was overloaded at that time (load average 180 on 14 cores by the janitor's line), so every timing and timeout of these runs is read with that. Read by the main session in the probe runner: its head comment and its run function (the session starts in a new git repository in the system temp folder with `--setting-sources project` and only the named plugin folders); the rest of the file was not read. The returned transcript is to be searched for any line of the installed drafts mod before the run counts as clean. The result is not on this TRDD yet.
RESULT OF RUN 1 (2026-11-18), which corrects the words "RUN 1 IS UNACCOUNTED FOR" and "The result is not on this TRDD yet" of the line above: the report of the agent's seven-step run reached the main session as a message (probe `probe-runner-1sf48wq2`, model haiku, 138 s, Claude Code 2.1.327) and was read whole by the main session; its key lines, copied verbatim, are in `reports_dev/mods-expert-developer-agent/XHHL29MP-probe/run1-key-lines.md` (gitignored). PROBE 1, the manual half, SEEN: the hook ran before each of four manual `/compact` commands and its record file was there afterwards; the automatic half was NOT RUN. PROBE 2 SEEN: `{ skip: reason }` stopped a manual `/compact` twice, and the pane showed "Not compacted" followed by the whole reason (74 characters, counted; a longer reason was not tried). PROBE 3 SEEN: `$.fs.write` created the missing `design/` and `design/handoffs/` on the first dispatch. PROBE 4 NOT RUN: no `precompute` dispatch occurred in this run. ALSO SEEN: the event has the keys `trigger`, `instructions` and `messages`, and `instructions` is absent when `/compact` has no text; `agentId` was not set; every message had a handle; the first handle changed after a compaction; a refused `/compact` added one message (counts 6, 7, 8); `next(e)` resolved to an object with the keys `messages`, `tokensBefore`, `tokensAfter`, `usage` and one message of role user; the context window was 1000000 with an automatic threshold of 967000. Cost by the record of the fourth dispatch, which was written before the last step of the run: 0.0073 USD; the cost of the whole probe session was not seen. NOT SHOWN by this run: an automatic compaction, a precompute, a subagent's compaction, a write failure, Desktop, managed settings, `-p` runs. The `system:` lines of the returned transcript are of the probe plugin only; the returned transcript is condensed, so that is no proof for the parts it cut. RUN 2 (six steps, started by the main session): its report had not arrived when this line was written. No box of the acceptance is ticked: box 1 needs the automatic half of probe 1 and probe 4.
OPEN after run 1: an automatic compaction needs a session filled to the threshold (967000 tokens of a 1000000 window by the record), which a cheap probe cannot reach as it is; a lower threshold through a setting was not looked for. Until one is found, the automatic half of probe 1, probe 4 and probe 7 stay unanswered, and the wiring of the handoffs mod must not rest on them.
PROBE 8, added on 2026-11-18 because run 1 exercised only `$.fs.write`: inside the `session.compact` hook, does a `git log` call through `$.process` return within the hook, and does a listing of `design/tasks` through the file calls of the mod work. The handoff of TRDD-0AL0B4Z0 needs both, and by a search of 2026-11-18 no code line of `hooks/` outside the tests, the handoffs and the converter folders calls a process yet. The main session runs it with the throwaway plugin extended for the two calls; the builder of the mod does not call the probe tool, because a probe report returns to the main session only. RUN 2: its report had not arrived at 11:38 of 2026-11-18; the probe tool stops a run at 10 minutes by its own description, and run 2 was a subset of run 1, so nothing waits for it.

## Acceptance

- [ ] Probes 1 to 4 are answered from a run, each with its saved output.
- [ ] Probes 5 to 7 are answered or handed to the USER with the reason they cannot be run here.
- [ ] The defaults of `hooks/handoffs/logic.ts` that a probe contradicts are corrected, each with a test.

## Approval log

- 2026-11-18T11:14:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T11:23:24+0100 — column → dev by main-agent@3-pillars-tasks-management. Probes 1 to 4 were dispatched to the mods-expert-developer agent on 2026-11-18.
