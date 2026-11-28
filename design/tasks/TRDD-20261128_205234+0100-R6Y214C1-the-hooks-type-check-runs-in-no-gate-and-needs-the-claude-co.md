---
trdd-id: R6Y214C1
title: The hooks type check runs in no gate and needs the Claude Code types folder a fresh clone lacks
column: backburner
status: tasked
created: 2026-11-28T20:52:34+0100
updated: 2026-11-28T22:41:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-28T20:52:34+0100
---

# The hooks type check runs in no gate and needs the Claude Code types folder a fresh clone lacks

Found 2026-11-28 by the final pre-publish gate of TRDD-P3A58658. npm run typecheck:hooks exits 2 on a fresh clone: 'no types folder found. Claude Code writes <root>/.claude-plugin/types/', and that folder is gitignored. With the folder of this checkout (types by Claude Code 2.1.332) it gives 0 errors on 37 files. tests/test_node_suite.py runs lint, typecheck (src), npm test and test:hooks, but not typecheck:hooks; scripts/publish.py (its lint stage is ruff and mypy) and git-hooks/pre-commit and pre-push do not run it either. So CI and the publish gate never type-check the mods. Decide how CI gets the types (a Claude Code command that writes them, with the 2.1.332 CLI CI installs) and add typecheck:hooks to the gate, or record why not. Mod code changes go to the mods-expert-developer agent (PRRD G53.1).

## Approval log

- 2026-11-28T20:52:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-28 main agent, from a read-only investigation (report reports_dev/sonnet-worker/20261128_223803+0100-r6y-types.md, gitignored): no claude command found writes .claude-plugin/types/ headlessly; claude plugin validate, plugin test and -p runs did not (the mods quickstart skill's engine-traps.md cites Claude Code issue 100837 for 2.1.295). An interactive load, claude --plugin-dir <root> under a pty, wrote the folder on this machine in two runs (about 30 s each), after which typecheck:hooks gave 0 errors. With an empty HOME the same load stopped at the first-run theme prompt and wrote nothing (exit 124 at 90 s). Not shown to work in CI: a Linux runner, a login or API key, the Linux script(1) form and the prompt sequence were not tested. Decision: not part of the first publish of TRDD-P3A58658; this card stays in backburner.
