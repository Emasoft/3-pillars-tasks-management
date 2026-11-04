---
trdd-id: 8WYTUN2F
title: Piped stdout is truncated when the CLIs call process.exit after printing
column: dev
status: tasked
created: 2026-11-04T13:40:38+0100
updated: 2026-11-04T15:37:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T13:40:38+0100
---

# Piped stdout is truncated when the CLIs call process.exit after printing

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-04

- Fix landed in the working tree, uncommitted: src/lib/pillar/stdio.ts (makeStdioPipeSafe), called first in src/scripts/trddgrep.mjs and in runPillarCli (src/lib/pillar/cli.ts); test tests/stdout-pipe-flush.test.mjs; sqlite-loader message says Node 22-26.
- NEXT ACTION: the orchestrator commits; nothing else is pending on this card once every box is ticked.
- Gotcha: a fast test reader hides the defect (the pipe never fills); the test holds its reader back until the child exits or 5 s pass. Wrap every pipe experiment in `timeout`: a blocking writer waits for a stalled reader by design. The exit code is chosen in an `exit` listener from the error each stream reported (stdout.errored reads undefined once the error event has fired, measured).

## Problem

Node writes to a pipe asynchronously on macOS (measured there; Node documents pipes as synchronous on Linux, so the loss was measured on macOS only). Once the 64 KiB pipe buffer is full the rest waits in a libuv queue, and process.exit discards it. trddgrep, prrdgrep and specgrep exit with process.exit right after printing, so a listing read through a pipe (the janitor reads --porcelain that way) lost rows: a 5 MB write then exit(3) delivered 65536 bytes.

Hang rule (consequence of the fix): output now waits for its reader. A caller must read stdout and stderr together, with a timeout; reading one stream to its end before the other can stall the tool once a pipe is full.

Early hang-up: a reader that closes stdout or stderr early (`| head -1`) ends the run with exit 141 (128+SIGPIPE) and no message, so under `set -o pipefail` a cut-short answer never reads as complete. Any other stream error exits 2 with one `<tool>: could not run` line, in all three tools.

## Done when

- [x] The fix is made once per entry point (trddgrep, and runPillarCli for prrdgrep and specgrep): blocking stdout and stderr on a pipe; EPIPE on either stream exits 141; any other stream error exits 2 with one `<tool>: could not run` line.
- [x] Tests pass under Node 22 and Node 26: a piped listing past 64 KiB is complete (trddgrep partial answer, prrdgrep list), `| head -1` under pipefail exits 141 with nothing on stderr, a stderr reader closing early exits 141, a non-EPIPE stdout error exits 2 in all three tools, a file redirect is complete.
- [x] sqlite-loader names the native range Node 22-26.
- [x] TRDD-E5TV4T47 carries the addendum on box 2 (one row per parseable card, exit 3 on omission, every byte reaches a pipe).

## Approval log

- 2026-11-04T13:40:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
