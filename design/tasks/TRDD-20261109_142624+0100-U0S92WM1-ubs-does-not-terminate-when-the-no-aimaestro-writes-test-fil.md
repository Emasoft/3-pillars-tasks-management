---
trdd-id: U0S92WM1
title: ubs does not terminate when the no-aimaestro-writes test file is scanned
column: backburner
status: tasked
created: 2026-11-09T14:26:24+0100
updated: 2026-11-09T16:17:17+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: user
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T14:26:24+0100
---

# ubs does not terminate when the no-aimaestro-writes test file is scanned

## Problem

`ubs` 5.4.17 does not terminate when `tests/no-aimaestro-writes.test.mjs` is scanned, and it is NOT the only file it stalls on. Non-termination is OBSERVED, never proven: every bounded run ended because its bound expired, while the Python grandchild kept burning CPU. `.githooks/pre-commit` excludes exactly ONE cause and the set of causes is not yet known, so a commit staging another stalling file rides the full 120 s bound and then fails open unscanned.

The count of stalling files is NOT recorded here, because it is not established — see "Measured" for why this machine could not separate "does not terminate" from "is slow" while the measurement itself was loading the box.

## Measured (2026-11-09, this machine)

- The spinner is `python -m ubs_core.js_scan` (not `js_scanner`, as an earlier reading of this said), a GRANDCHILD of the `bash /opt/homebrew/bin/ubs` wrapper. It sustains ~100% CPU: sampled at 6 s, at 16 s and at 26 s it had accumulated 5.30 s, 13.27 s and 27.71 s of CPU respectively. It is a busy loop, not I/O wait.

- Killing the `ubs` WRAPPER by pid does NOT kill that grandchild: a sweep that killed only the wrapper left 21 grandchildren burning the box, at a load several times its core count. This is a property of killing the wrapper, NOT of the hook: `timeout 10 ubs <file>` exited 124 and left nothing behind when tested directly, because timeout signals the process group. The damage came from hand-written kill loops in this session's measurements, and the hook was never the source.
- Deterministic within the measurements that survived: the file alone stalled in every sweep, and any staged set containing it stalled. This is the ONE file whose behaviour was consistent across every run.
- NOT neutralised by: `--skip-type-narrowing`, `UBS_SKIP_TYPE_NARROWING=1`, `--skip=js.debug`, `--skip=js.type-narrowing`.
- Neutralised by `--exclude=tests/no-aimaestro-writes.test.mjs` — the same run then finishes in about 1 s.
- FALSE AS FIRST WRITTEN. This card first said "the other 37 test files scan normally". The first sweep counted 21 of them stalling, so that sentence was wrong whichever sweep you believe — and it was written from an early spot check of four files, not from a full sweep.

- KILL-SWEEP (2026-11-09): each test file was scanned on its own, with a 25 s bound, and every overrunning run was killed with its process group. The first sweep recorded 21 of 37 not finishing, but it ran while 21 of its own leaked grandchildren were still burning the machine at a load several times its core count, so those timings are unusable. A CLEAN re-run was started and DISAGREED with the first on at least one file (tests/freshness-git-status.test.mjs finished in sweep 1, overran in sweep 2), which means the host could not currently separate "does not terminate" from "is slow". THE COUNT IS THEREFORE UNESTABLISHED. What IS established: the hang is not confined to tests/no-aimaestro-writes.test.mjs.

- MEASUREMENT PRECONDITION, learned the hard way: killing the `ubs` wrapper leaves its `ubs_core.js_scan` grandchild running at 100% CPU, so abandoned runs self-amplify. Every sweep here had to be killed by pid from a process-table snapshot, and the machine checked back to idle, before its numbers meant anything.

- CONCLUSION: the hang is NOT specific to tests/no-aimaestro-writes.test.mjs, so the hook's single-file exclusion cannot cover the real set. How many test files stall is UNMEASURED — sweep 2 said 21 of 37, sweep 3 disagreed with sweep 2 on a file, and neither ran on a quiet machine. Establishing that set is the first Done-when box below.
- Reduction so far: the trigger lives in the last ~17 lines of the file; the sweep test alone reproduces it; deleting the statement `const r = cli(...)` stops it, so that call is load-bearing. A hand-written 16-line file containing the same shapes does NOT hang, so the surrounding module context matters and the repro is not yet minimal.

## Why this is its own card

TRDD-O37YSM4Q (the commit-hook card) shipped the exclusion and recorded the measurement, but a defect that exists only in a shell-script comment is invisible to the board and to anyone reading the corpus. The exclusion is a deliberate, announced hole in the gate; it needs an owner.

## Done when

- [ ] a committed fixture reproduces the hang on an unmodified `ubs`, reduced as far as the load-bearing statement
- [ ] against the installed `ubs` (version recorded with the fixture, and the checksum of the binary), a re-run of the SAME command on that fixture returns, exits with a recorded code, reports the fixture by name in the scanned-file list, and the finding counts are recorded — so that a run which returns without scanning, or returns 2/3/124, cannot satisfy this box

- [ ] the full stalling set is measured on an IDLE machine (load average below 1 at start, no `ubs` process alive before and after), and the hook is not considered fixed until that set is empty
- [ ] the `--exclude` and its notice are removed from `.githooks/pre-commit`, and a real commit proves the file is scanned
- [ ] if the trigger turns out to be this repository's file rather than `ubs`, the file is changed instead of the tool, and the exclusion never returns
- [ ] EHT (parent cannot reach complete until this is terminal): the defect is reported to the upstream project that publishes `ubs`, naming the reproducing fixture, the `ubs` version, and the exit-code/timeout observed — ONLY after the user authorises an outward-facing post and the target repository is confirmed. This is an Effects Handling Task, not a condition of the fix, and it is blocked on a human decision by design.

## Approval log

- 2026-11-09T14:26:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-09T16:20:00+0100 — DISCLOSURE, no column change. The frontmatter reads mandated-by: user because trddgrep new writes that field from the --authority flag this session passed (src/lib/trdd-create.ts:360, mandated-by: opts.authorAuthority). That flag records the AUTHORITY the creating session claimed under, and in this standalone project the session's own agent is the approver — it does NOT mean the user asked for this card. No user directive exists for it: this agent minted it while working the commit-hook directive. trddgrep set and trddgrep edit both refuse to change mandated-by (it is a RECORD_ONLY_FIELD), so the field cannot be corrected by tooling today; this entry is the correction of record.

## Open questions

- Is the trigger in the FILE or in ubs? A hand-written 16-line file with the same shapes does NOT stall, so the surrounding module context is load-bearing. Until the fixture is minimal, any upstream report is a report of symptoms.
- Is it non-termination, or a very slow scan? A 25 s bound cannot tell them apart on a loaded machine, and the reduced file's runtime on an idle machine is unknown. Delay the 'it hangs' wording until a run has been given, say, 30 minutes on an idle box and still not returned.
