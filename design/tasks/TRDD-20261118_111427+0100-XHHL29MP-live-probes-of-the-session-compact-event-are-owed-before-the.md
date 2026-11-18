---
trdd-id: XHHL29MP
title: Live probes of the session.compact event are owed before the handoffs mod is wired
column: dev
status: tasked
created: 2026-11-18T11:14:27+0100
updated: 2026-11-18T11:23:24+0100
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

## Acceptance

- [ ] Probes 1 to 4 are answered from a run, each with its saved output.
- [ ] Probes 5 to 7 are answered or handed to the USER with the reason they cannot be run here.
- [ ] The defaults of `hooks/handoffs/logic.ts` that a probe contradicts are corrected, each with a test.

## Approval log

- 2026-11-18T11:14:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T11:23:24+0100 — column → dev by main-agent@3-pillars-tasks-management. Probes 1 to 4 were dispatched to the mods-expert-developer agent on 2026-11-18.
