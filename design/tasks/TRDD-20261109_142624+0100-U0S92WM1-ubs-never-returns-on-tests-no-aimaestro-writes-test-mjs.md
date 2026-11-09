---
trdd-id: U0S92WM1
title: ubs never returns on tests/no-aimaestro-writes.test.mjs
column: backburner
status: tasked
created: 2026-11-09T14:26:24+0100
updated: 2026-11-09T14:26:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: user
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T14:26:24+0100
---

# ubs never returns on tests/no-aimaestro-writes.test.mjs

## Problem

`ubs` 5.4.17 does not return on `tests/no-aimaestro-writes.test.mjs`. It is not slow: it burns CPU in a loop and never finishes. `.githooks/pre-commit` therefore excludes that file, printing a notice whenever it is staged — so every commit made while this file is staged goes to disk with that one file unscanned.

## Measured (2026-11-09, this machine)

- Wall and CPU both stop at 21 s / 21 s inside `python -m ubs_core.js_scanner`, with NO child process alive. A scanner-side loop, not I/O or a stuck subprocess.
- Deterministic: the file alone hangs, and any staged set containing it hangs.
- NOT neutralised by: `--skip-type-narrowing`, `UBS_SKIP_TYPE_NARROWING=1`, `--skip=js.debug`, `--skip=js.type-narrowing`.
- Neutralised by `--exclude=tests/no-aimaestro-writes.test.mjs` — the same run then finishes in about 1 s.
- The other 37 test files in this repo scan normally.
- Reduction so far: the trigger lives in the last ~17 lines of the file; the sweep test alone reproduces it; deleting the statement `const r = cli(...)` stops it, so that call is load-bearing. A hand-written 16-line file containing the same shapes does NOT hang, so the surrounding module context matters and the repro is not yet minimal.

## Why this is its own card

TRDD-O37YSM4Q (the commit-hook card) shipped the exclusion and recorded the measurement, but a defect that exists only in a shell-script comment is invisible to the board and to anyone reading the corpus. The exclusion is a deliberate, announced hole in the gate; it needs an owner.

## Done when

- [ ] a committed fixture reproduces the hang on an unmodified `ubs`, reduced as far as the load-bearing statement
- [ ] a re-run of the same `ubs` command on that fixture returns, with the wall time recorded on the card
- [ ] the `--exclude` and its notice are removed from `.githooks/pre-commit`, and a real commit proves the file is scanned
- [ ] if the trigger turns out to be this repository's file rather than `ubs`, the file is changed instead of the tool, and the exclusion never returns
- [ ] the defect is reported to the `ubs` project — only after the user authorises an outward-facing post

## Approval log

- 2026-11-09T14:26:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
