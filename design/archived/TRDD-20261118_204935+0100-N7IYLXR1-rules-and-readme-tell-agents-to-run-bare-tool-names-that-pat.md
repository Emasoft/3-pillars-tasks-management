---
trdd-id: N7IYLXR1
title: rules and README tell agents to run bare tool names that PATH resolves to the ai-maestro copy
column: complete
status: archived
created: 2026-11-18T20:49:35+0100
updated: 2026-11-19T00:01:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:49:35+0100
---

# rules and README tell agents to run bare tool names that PATH resolves to the ai-maestro copy

## Issue
Audit rows I1, I2, I4, I5 (report named on TRDD-QOTJU5XU). `rules/prrd-design-rules.md` (lines 14, 29, 34, 35, 83-85), `rules/references/prrd-design-rules-full.md` and the README (28 hits) give commands as a bare `prrdgrep`, `trddgrep` or `specgrep`. On this machine `~/.local/bin/trddgrep` is the ai-maestro launcher and comes first on PATH (TRDD-0NOVKVWW), so an agent that follows the rules runs another product. The installer already substitutes `{{3P_DATA_DIR}}` into the rules (`scripts/install-rules.mjs` 275) and installs shims in `<DATA>/bin`.
## Task
Make the installed rules name the tools by the absolute shim path (a new token such as `{{3P_BIN_DIR}}`), and make the README say how to call the plugin tools when another copy is on PATH. Changing PATH itself is the USER decision of TRDD-0NOVKVWW.
## Acceptance
- [x] An installed rule names each tool by an absolute path inside this plugin data folder, and the installer test covers the new token.

## Approval log

- 2026-11-18T20:49:35+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T00:01:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the installed rules name every tool command by the plugin shim path; checked by diff, two sweeps and four test files.

## Result (2026-11-19)

Worker report `reports_dev/sonnet-worker/20261118_235449+0100-N7IYLXR1-bin-token.md`; installer, README and rule diffs read whole by the main session. `scripts/install-rules.mjs` substitutes a new token `{{3P_BIN_DIR}}` with the absolute `<DATA>/bin` dir the shims are installed in (the same `path.join(dataNorm, "bin")` as `installShims`), single-quoted only when it holds a character outside a shell-safe set. Every command an agent is told to run in `rules/prrd-design-rules.md` and the two references now starts with it; prose naming a tool is unchanged. The installed rule bytes therefore differ per host, which is acceptable for files under `~/.claude/rules` that are never committed. README: one sentence near line 33 on another copy first on PATH and where the shims are. Tests added: the token is replaced (also for a DATA dir with a space), no installed file keeps a `{{` token, every installed file carries the sha of its own body, and a rules-text guard against bare commands (seeded samples). Checked by the main session: a bare-command grep over `rules/` finds only prose, and over `skills/` and `commands/` nothing; run alone on the combined tree after both workers stopped: rules-text 10/10, installer 28/28, data-bin-shim 19/19, uninstall-rules 13/13. Not run: the full suite.
