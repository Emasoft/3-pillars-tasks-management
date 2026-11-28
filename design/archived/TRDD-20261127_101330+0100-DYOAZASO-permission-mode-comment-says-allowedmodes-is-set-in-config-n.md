---
trdd-id: DYOAZASO
title: permission-mode comment says allowedModes is set in /config - not verified
column: complete
status: archived
created: 2026-11-27T10:13:30+0100
updated: 2026-11-28T08:24:39+0100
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
implementation-commits: [777283a]
---

# permission-mode comment says allowedModes is set in /config - not verified

hooks/permission-mode/logic.ts line 67 says the allowedModes plugin option is set by the person in /config. Neither the README worker nor the main session confirmed where a user edits a plugin userConfig option. The public README names only the plugin option. Check the Claude Code docs and correct the comment.

## Approval log

- 2026-11-27T10:13:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T08:24:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the three texts and the test now name the plugin configuration dialog, not /config (777283a); boxes written at close on the USER order to finish the remaining issues.

## Notes

2026-11-28 main agent, read in the docs with curl: plugins/manifest-reference.md line 440 says "Each option of each enabled plugin also appears as a row in the `/config` panel, except `sensitive` options and `multiple` lists." allowedModes is `multiple: true` (.claude-plugin/plugin.json), so it is NOT in /config. It is set in the configuration dialog of the interactive /plugin interface (at install or enable), later with `/plugin configure <plugin>@<marketplace>` or `claude plugin configure`, and saved under pluginConfigs in the user settings.json (manifest-reference.md line 488). Fix: hooks/permission-mode/logic.ts:66-67 says "set by the person in /config"; reword to the /plugin configuration dialog. Mod code, so the mods-expert-developer agent edits it (PRRD G53.1).

## Acceptance

- [x] The allowedModesOf comment, the set_mode refusal text (logic.ts) and the start-up log line (register.ts) no longer send the person to /config; they name the configuration dialog shown when the plugin is enabled, or /plugin configure (777283a).
- [x] The test pinning the refusal text follows the new wording, and npm run typecheck:hooks reports 0 error lines on 29 of 29 hooks files (run by the main agent on 777283a).
