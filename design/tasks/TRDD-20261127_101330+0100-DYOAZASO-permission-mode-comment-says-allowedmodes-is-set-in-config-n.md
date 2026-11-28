---
trdd-id: DYOAZASO
title: permission-mode comment says allowedModes is set in /config - not verified
column: backburner
status: tasked
created: 2026-11-27T10:13:30+0100
updated: 2026-11-28T06:49:21+0100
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
approval-datetime: 2026-11-27T10:13:30+0100
---

# permission-mode comment says allowedModes is set in /config - not verified

hooks/permission-mode/logic.ts line 67 says the allowedModes plugin option is set by the person in /config. Neither the README worker nor the main session confirmed where a user edits a plugin userConfig option. The public README names only the plugin option. Check the Claude Code docs and correct the comment.

## Approval log

- 2026-11-27T10:13:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-11-28 main agent, read in the docs with curl: plugins/manifest-reference.md line 440 says "Each option of each enabled plugin also appears as a row in the `/config` panel, except `sensitive` options and `multiple` lists." allowedModes is `multiple: true` (.claude-plugin/plugin.json), so it is NOT in /config. It is set in the configuration dialog of the interactive /plugin interface (at install or enable), later with `/plugin configure <plugin>@<marketplace>` or `claude plugin configure`, and saved under pluginConfigs in the user settings.json (manifest-reference.md line 488). Fix: hooks/permission-mode/logic.ts:66-67 says "set by the person in /config"; reword to the /plugin configuration dialog. Mod code, so the mods-expert-developer agent edits it (PRRD G53.1).
