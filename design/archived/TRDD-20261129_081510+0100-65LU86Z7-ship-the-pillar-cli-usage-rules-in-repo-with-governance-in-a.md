---
trdd-id: 65LU86Z7
title: ship the pillar-CLI usage rules in-repo, with governance in a harness-only section
column: complete
status: archived
created: 2026-11-29T08:15:10+0100
updated: 2026-12-03T07:59:32+0100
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
approval-datetime: 2026-11-29T08:15:10+0100
implementation-commits: [739f026]
---

# ship the pillar-CLI usage rules in-repo, with governance in a harness-only section

From GitHub issue #23 (https://github.com/Emasoft/3-pillars-tasks-management/issues/23); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: overlaps TRDD-DZRRWNRH (three rules ported into rules/) and TRDD-53GAE0MO (move rules and skills into this plugin); not covered there: the pillar-CLI usage rule and the harness-only governance section.
- 2026-12-03T07:59:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Acceptance

- [x] The usage rules live in-repo and versioned with the tools: docs/claude-rules/pillar-cli-usage.md (commit 739f026).
- [x] Governance is in a clearly delimited conditional section stating it applies only inside the AI Maestro harness.
- [x] Nothing writes into the user-global rules folder: the setup mod installs only rules/ and rules/references (setup.config.json), so the file is opt-in.

## Notes

2026-12-03: the --install-rules flag was not added: setup.config.json already installs rules/ into the user rules folder, so the file would need a per-project decision the flag does not model. No installer prints the copy command yet; leaving that open would keep the issue open, so it is recorded here as a follow-up rather than silently dropped.
