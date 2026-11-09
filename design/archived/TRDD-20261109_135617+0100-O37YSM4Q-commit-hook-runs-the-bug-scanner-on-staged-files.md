---
trdd-id: O37YSM4Q
title: commit hook runs the bug scanner on staged files
column: complete
status: archived
created: 2026-11-09T13:56:17+0100
updated: 2026-11-09T14:01:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: user
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T13:56:17+0100
---

# commit hook runs the bug scanner on staged files

Owner directive 2026-11-09: add /ultimate-bug-scanner to the commit git hook.

## Approval log

- 2026-11-09T13:56:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-09T14:01:20+0100 — COMPLETE by main-agent@3-pillars-tasks-management. hook written, installed and proven by a refused commit and a passing commit.

## Done when

- [x] a repo-local hook exists and is what git actually runs (proven by a real commit, not by a hand-run)
- [x] a staged CRITICAL finding refuses a real commit (HEAD unchanged)
- [x] a staged clean file, a markdown-only commit, and a missing scanner all pass with a warning
- [x] warnings alone do not block (this tree's warnings are false positives)
- [x] no other project on the machine is gated by it

## Evidence

- Hook: .githooks/pre-commit (tracked). Installed with 'git config --local core.hooksPath .githooks': the machine sets a GLOBAL core.hooksPath, so <repo>/.git/hooks is never consulted.
- Measured in a scratch repo with the same hook: clean commit exit 0; eval/innerHTML file exit 1 and HEAD did not move; markdown-only exit 0; ubs off PATH exit 0 with a warning; warnings-only exit 0.
- Measured in this repo: a staged reports_dev/.ubs-critical-probe.ts with eval+innerHTML was REFUSED (HEAD stayed f7fd4e5, commit count 177); removing it let the same commit through as cf77fa1.
- Scope is 'ubs --staged --exclude=tests/no-aimaestro-writes.test.mjs'. That exclusion is measured: ubs 5.4.17 never returns on that file (21 s CPU in 21 s wall inside ubs_core.js_scanner, no child process), and the same staged set with --exclude finishes in about 1 s. The hook prints the exclusion whenever that file is staged, so the hole is visible at the moment it applies.
- Bounded at 120 s. A scan that cannot answer (missing scanner, env error, bound exceeded) prints a warning and lets the commit through: one scanner defect must not make the repo uncommittable, because the only escape then is --no-verify for every later commit.
- Remaining defect, out of scope here: ubs hangs on that test file. Not filed as its own card yet; the exclusion comment carries the measurement.
