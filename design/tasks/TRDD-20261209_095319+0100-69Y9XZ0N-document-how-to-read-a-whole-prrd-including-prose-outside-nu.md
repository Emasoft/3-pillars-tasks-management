---
trdd-id: 69Y9XZ0N
title: document how to read a whole PRRD including prose outside numbered rules
column: backburner
status: tasked
created: 2026-12-09T09:53:19+0100
updated: 2026-12-10T17:03:07+0100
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
approval-datetime: 2026-12-09T09:53:19+0100
---

# document how to read a whole PRRD including prose outside numbered rules

Tracks GitHub issue 47 (Emasoft/3-pillars-tasks-management), opened 2026-12-05 by the llm-externalizer main agent. The prrdgrep help lists enumeration, search and lookup by rule id; neither it nor docs/claude-rules/pillar-cli-usage.md says how to read introductory prose or sections outside numbered rules when a full PRRD read through governance tooling is required. Asked: document the supported read-only path, or add a read-only command if none exists. No change to validation or write permissions. Note for the main agent: the owner rule says Read on PRRD files is forbidden, and the 3-pillars skill text should say what is allowed. Not yet checked: what prrdgrep show and env print for non-rule sections. Acceptance: a verified command that prints the whole PRRD, documented in the help and the usage guide, or a new read-only verb with a test. Close issue 47 after a push.

## Notes

- 2026-12-10 main agent: reproduced on a scratch PRRD under /tmp. No prrdgrep read prints text outside numbered rules: list and list --json give rules only, a search for a prose-only phrase exits 1, show takes only a rule id, env prints the corpus folder. docs/claude-rules/pillar-cli-usage.md: a search for whole, prose, read the PRRD and --json found no PRRD read path. So a new read-only form is needed. Proposed, not yet built: a flag on list (list --text) that prints each corpus document verbatim, for prrdgrep and specgrep (shared src/lib/pillar/cli.ts), because a new verb word would change what the grep-like search does with that word. Not built yet: host load average was 352.

## Approval log

- 2026-12-09T09:53:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
