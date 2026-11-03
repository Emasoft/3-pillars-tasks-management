---
trdd-id: 53GAE0MO
title: Move every 3-pillars rule skill hook and detector into this plugin
column: backburner
status: tasked
created: 2026-11-04T00:03:26+0100
updated: 2026-11-04T00:23:41+0100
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
- 2026-11-04, relayed by the janitor session (cross-session message, not typed in this session), verbatim: "the trddgrep as all the other tools must migrate in the 3-pillars plugin now. it will install them at user scope (in the path or symlinked in bin) when it will be installed, so they will be available globallly. what it needs me for? ask the claude of the 3-pillars plugin with sendmessage instead."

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
- [ ] the tools reach agents from this plugin (PATH design and the ai-maestro hand-over per the migration plan section 4 and phase P3), and trddgrep --version names this plugin
- [ ] a test pins the trddgrep --porcelain format (TAB: path, id, column, zone, title), which the janitor depends on

## Session decisions 2026-11-04 (the USER may veto)

- Inventory: reports_dev/smart-worker/20261104_000131+0100-3pillars-asset-inventory.md (janitor, ai-maestro-plugin, ai-maestro, installed copies; 13 risks, 7 open questions).
- Four questions were asked by AskUserQuestion and got no answer in 300 s; the recommended option is taken until the USER says otherwise: the 4 tools are trddgrep, prrdgrep, specgrep and a new trddkanban (the earlier recorded USER answer; memgrep stays with the janitor); the janitor TRDD detectors and the STATE hook move here and run from this plugin hooks (session start and a throttled per-turn check, no cron); the ai-maestro overlays move here behind a header that makes them apply only in a registered ai-maestro agent folder; the role plugins (architect, autonomous, maintainer, visual-communicator) are in scope in a later phase.
- trdd_common.py: the janitor keeps no card reader; dispatch.py _blocked_reason and the secret-shield gate test call trddgrep from PATH (USER ruling relayed above).
- Tools on PATH: at every session start this plugin links ~/.local/bin/trddgrep, prrdgrep, specgrep (and trddkanban) to its bin/ launchers; trddgrep --version prints "3-pillars-tasks-management <version>"; ai-maestro install-messaging.sh writes the same names today and must stop (hand-over with the ai-maestro session, none running now).
- Takeover: this plugin installer overwrites a rule file with the janitor stamp or marker and without its own; it takes over governance-trdd-kanban.md and trdd-read-whole-card.md once after a .bak copy; it never touches any other file without its marker; version= is the plugin semver, overwrite only when newer; publish only after janitor release N is installed.
- References install to ~/.claude/rules-reference/ under their current names, with the marker; FULL REFERENCE lines point there.
- Uninstall: a command this plugin ships removes only files with its marker; no hook runs after an uninstall.
- The janitor worktree branch fix/prrd-bootstrap-init now only supplies text: 698782e4, 127926b5 and the governance-trdd-kanban.md edits are ported into this plugin rules/ when it is created; the worktree is removed only with the USER word.
- Superseded by the migration plan design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md (2026-11-04): the 4th tool is OPEN (decision D1: the earlier trddkanban answer conflicts with the relayed ruling that all the other tools migrate, and ai-maestro calls memgrep the 4th pillar tool); the PATH line above is PROVISIONAL (a stable shim in this plugin DATA dir, linked from ~/.local/bin only after the ai-maestro hand-over P3, a backup of the ai-maestro launchers and the USER word, decision D5).
- The migration plan is the authoritative design of this card; on any disagreement the plan wins over the lines above.
- Also superseded by the plan: the trdd_common line above. The janitor importers call trddgrep --porcelain only where path, id, column, zone and title suffice; the richer ones (STATE blocks, blocked-by, npt, eht, implementation-commits) call a new trddgrep show --json (plan phase P1).
