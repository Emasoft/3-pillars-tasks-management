---
trdd-id: XXXJKU4P
title: A probe session carries the connector tools of the person and the easel tool although only the project settings were to load
column: backburner
status: tasked
created: 2026-11-18T12:09:30+0100
updated: 2026-11-18T13:37:06+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:09:30+0100
---

# A probe session carries the connector tools of the person and the easel tool although only the project settings were to load

## Issue

Seen by the main session on 2026-11-18 in the outputs of the two automatic-compaction probe sessions of TRDD-XHHL29MP (`reports_dev/sonnet-worker/XHHL29MP-auto/runA-out.md` and `runB-out.md`, gitignored), launched with `--setting-sources project` and one `--plugin-dir`. The `/context` output of run B lists under "MCP tools" the tools `mcp__claude_ai_Claude_Docs__batch`, `__create`, `__delete`, `__export`, `__guide`, `__query`, `__read`, `__update` and `mcp__easel__chart`. In the two raw transcripts the word `easel` is on 30 and 18 lines and `claude_ai_Claude_Docs` on 14 and 10; `mods-expert`, `requirements-drafts`, `janitor`, `agentlens` and `tokensaver` are on none. The skills list of that output shows built-in skills only.

So the installed plugins of the person named above stayed out, as TRDD-XHHL29MP says, but the session was not bare: it had the connectors of the person's claude.ai account and an easel tool. Not established: whether easel is bundled with Claude Code or is a plugin of the person; whether a connector tool can be called by such a session without a prompt (the pane of the first run of the plugin's own probe tool showed automatic permission mode; the mode of the two sessions this TRDD is about was not read); whether the plugin's own probe tool starts its sessions the same way. A probe session runs prompts on a small model, and `__delete` and `__update` act on the person's documents.

## Task

1. Establish where the two tool sets come from, and which launch flag or variable keeps them out of a probe session.
2. Add it to the runner `scripts_dev/probe-autocompact.py` and write the finding for the owner of the mods-expert-developer plugin's probe tool (route as on TRDD-S59MRO4I).
3. Until then every probe step is a fixed prompt that names no document tool, and the briefs say so.

## Acceptance

- [ ] The source of both tool sets is named from a run or a document.
- [ ] A probe session started by this project's runner lists neither, shown by its `/context` output.

## Approval log

- 2026-11-18T12:09:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Seen again (2026-11-18)

The chain probes of TRDD-XHHL29MP seeded a copy of `design/tasks` (346 tracked TRDD files) into the temporary repository of such a session, which carries the person's connector tools. No secret is expected in tracked TRDD files and the hook read them locally, but a later probe that seeds project files must weigh this. The cost stop of those probes (0.50 USD per session) was read by the worker from its own records; the main session saw only the two lower bounds in its report.
