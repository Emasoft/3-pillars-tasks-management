---
trdd-id: 53GAE0MO
title: Move every 3-pillars rule skill hook and detector into this plugin
column: backburner
status: tasked
created: 2026-11-04T00:03:26+0100
updated: 2026-11-04T00:04:45+0100
current-owner: user
created-by: user
task-type: refactor
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-04T00:03:26+0100
---

# Move every 3-pillars rule skill hook and detector into this plugin

## Approval log

- 2026-11-04T00:03:26+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## USER directives

- 2026-11-03: "this plugin is being developed to replace the scattered 3-pillars rules that were scattered between 3 different plugins (ai-maestro project scope, ai-maestro-plugin and ai-maestro-janitor). so you must move all the rules, skills and hooks/agents (if any) here, in this plugin. no more things left in other plugins that are related to the 3-pillars-rules. this plugin will be then installed at user scope, and all agents will have full access to the rules, the skills and the 4 tools of the 3-pillars system. in addition to a mod that we are going to create soon that will display the kanban board of the whole fleet."
- 2026-11-03: "so you can sendmessage to the janitor instance claude that you are going to move the files of the 3-pillars from the janitor plugin to this plugin."
- 2026-11-03: "yes, you have the permission to edit the rules. but remember that those files must be integrated in the plugin and copied/deployed in the rules folder of ~/.claude  every time the plugin is installed or updated."
- 2026-10-21 (USER ruling 3, quoted in design/specs/proposals/20261023-3-pillars-multiscope-workgroup-revision-plan.md): nothing is removed from the other plugins until this plugin is published on Emasoft/emasoft-plugins and installed at user scope.

## Janitor coordination (provisional until the USER reviews the plan)

- Janitor session agrees with the order and lists its 3-pillars files: rules prrd-design-rules.md, trdd-design-tasks.md, universal-kanban.md; references prrd-design-rules-full.md, trdd-design-tasks-full.md, universal-kanban-3p300-columns.md; detectors trdd-drift.py, trdd-reminder.py, trdd-state-reconciliation.py, trdd-cross-card-blindspot.py, report-to-trdd-drift.py; hook on-session-start-trdd-state.py; library trdd_common.py; the trdd-* tests. Janitor card TRDD-8FYNVBWL (janitor repo).
- Marker of this plugin installed rules: first line <!-- 3-pillars-tasks-management:installed-rule version=X -->; janitor release N never overwrites or removes a file containing 3-pillars-tasks-management:installed-rule.
- Order: janitor release N (respects the marker; its five TRDD detectors and STATE hook stand down while 3-pillars-tasks-management@emasoft-plugins is enabled), then this plugin publish and user-scope install, then janitor release N+1 (drops its 3-pillars files and calls trddgrep --porcelain). No publish on either side without the USER.
- Must be kept by the moved detector: janitor TRDD-OEEH2W28 fixes (TERMINAL_COLUMNS lacks completed; check 4 on a never-shipped blocker), the 842a8835 test, the blocked-by DONE_COLUMNS hold that janitor TRDD-2V7OAUPE relies on.

## Open decisions

- USER: trdd_common.py users in the janitor (dispatch.py _blocked_reason, tests/test_secret_shield_wiring_gate.py) switch to trddgrep --porcelain (janitor reading, not yet a USER ruling) or keep a small reader.
- USER: whether this plugin runs the five TRDD detectors (it has no scheduler) or the janitor keeps running them.
- USER: the ai-maestro overlays (seeded per agent workdir by the ai-maestro server) need a self-gating header if shipped at user scope; their removal from ai-maestro is the supervising session work.
- Plan: where the references install (~/.claude/rules-reference/ or this plugin DATA dir); takeover of janitor-stamped files without ping-pong with older janitor sessions; meaning of version= in the marker; cleanup when this plugin is uninstalled; which trddgrep binary the janitor calls; messaging the ai-maestro-plugin owner and the supervising session (ask the USER first).

## Done when

- [ ] an inventory of every 3-pillars rule, reference, skill, hook, agent, detector and script in the janitor, ai-maestro-plugin and ai-maestro, with how each reaches agents, is recorded
- [ ] the migration plan is reviewed and approved by the USER
- [ ] this plugin ships rules/ and its references, installed into ~/.claude at every install and update, with its marker
- [ ] this plugin ships the skills, hooks and agents of the inventory
- [ ] the other plugins drop their copies only after this plugin is published and installed at user scope
- [ ] no 3-pillars rule, skill, hook or agent is left in another plugin
