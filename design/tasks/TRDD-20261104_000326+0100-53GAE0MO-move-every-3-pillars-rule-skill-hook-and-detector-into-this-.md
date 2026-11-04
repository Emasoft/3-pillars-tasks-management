---
trdd-id: 53GAE0MO
title: Move every 3-pillars rule skill hook and detector into this plugin
column: todo
status: tasked
created: 2026-11-04T00:03:26+0100
updated: 2026-11-04T16:08:57+0100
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
blocked-by: []
pre-block-column: 
blocker-probe: grep -c ^USER-ANSWERS-D1-D7-RECORDED design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md
blocker-holds-if: not-match:^[1-9]
---

# Move every 3-pillars rule skill hook and detector into this plugin

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-04

- GOAL 2026-11-04 (USER /goal, quoted under USER directives; supersedes the bullet below that says nothing in P1-P5 is built before todo): it orders the work of P1 (build here), P2 (janitor release N), P4 (publish on Emasoft/emasoft-plugins, install at user scope), the janitor half of P5 (gated below) and messaging the janitor session; it answers none of D1-D7, and the USER has not reviewed the plan document. On any disagreement this GOAL line wins over the plan document and over every other line of this card. The janitor half of P5 runs only after P0b and once the janitor reaches this plugin tools without PATH (an explicit path from this plugin cache or DATA shim), or after D5 and D6. Decisions under it, the USER may veto: D1 trddgrep, prrdgrep and specgrep move here, memgrep stays with the janitor, no 4th tool now. D2 move: the five TRDD detectors and the STATE hook are ported to Node and run from this plugin hooks: the USER directive of 2026-11-03 orders the move ("move all the rules, skills and hooks/agents ... no more things left in other plugins that are related to the 3-pillars-rules"); porting them to Node is this session choice. D3 the overlays stay with ai-maestro. D4 role plugins later. OPEN, for the USER: D5 (~/.local/bin launchers), D6 (ai-maestro contact), D7 (asked by AskUserQuestion, no answer in 300 s): until answered the installer takeover list is empty and it never writes those three user files. Correction: commit 87e0c38 recorded D7 as taken over and the janitor half of P5 as approved; D7 and the P5 wording are corrected here.
- The design is the migration plan design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md (821c00c, revised in 8e6efb1 after its reviews). On any disagreement the plan wins over the lines of this card, except the GOAL line, which wins over the plan.
- The design lives in that separate spec proposal file by choice, not expanded in place on this card (a deviation from 3P-TRDD-13): it spans many cards and several repositories.
- Column: todo (2026-11-04): the USER /goal orders the audit, publish, install and janitor removals that the plan describes. It answers none of D1-D7 (D1-D4 are session defaults the USER may veto; D5, D6 and D7 stay open and gate only their own parts: the ~/.local/bin links, any ai-maestro contact, the three user files), so the blocker USER-ANSWERS-D1-D7-RECORDED is superseded, not met, and the USER has not reviewed the plan document. This session approved the move under the goal (outside the ai-maestro harness the project Claude approves its own cards). P1 increments run as derived cards.
- Janitor coordination (2026-11-04): contracts 1-8 sent and noted by the janitor session. It records its side on its card TRDD-8FYNVBWL and keeps its trddgrep --version check off until this plugin is installed and 0.2.0 ships. Per the janitor session (rules_installer.py 3.8.13, not verified here), 3.8.x overwrites any same-named rule with a foreign first line on every SessionStart, without backup; agreed policy is in plan section 4 (write the three rules when the janitor is absent or its installed user-scope version is >= 3.9.0, numeric semver, keys prefixed ai-maestro-janitor@; retake known janitor bodies on every own SessionStart). Janitor 3.9.0 skips a file whose bytes start with `<!-- 3-pillars-tasks-management:installed-rule`; it is blocked on the owner's approval of this plan and on its TRDD-90LAMQ8B test failures.
- PATH (plan section 4, D5) is provisional and blocked on the ai-maestro hand-over P3; no ai-maestro session has been contacted (D6).
- NEXT ACTION (2026-11-04 16:30): data-loss claim refuted (28 runs). In flight: A56JNREB guard (src), installer presence gate (publish blocker), launcher follow-ups (GPKCJ7PG launcher box, WSJZJBMS two boxes). Then TJ5EON8O, M6CXTR4L reconcile, an export script with the PUBLISH GATE as code, validation and a leak scan, publish 0.2.0 (private repo default, USER may veto; check the marketplace CI first), install at user scope; then the D2 port; janitor releases as named in GOAL SCOPE. D5 and D6 stay gated.
- GOAL SCOPE (2026-11-04, written 15:33, reworded 15:38 after review): 0.2.0 delivers the tools, references and DATA-dir shims only, so the goal is NOT met at its install. Releases are named the same way everywhere: janitor "3.9.0" = marker-skip and never-overwrite only, no stand-down; "N+1" (PROPOSAL pending the owner) = the janitor stops installing its three rules and three references only where this plugin is PRESENT; "the release after the D2 port" (PROPOSAL) = it stands down its five TRDD detectors and STATE hook only where PRESENT, and only after the D2 port lands here; harness (thin_harness) sessions are excluded until P0b; D2 is a design task, not a straight port (the janitor runs them on its heartbeat cron and this plugin has no scheduler). Only the USER can instead decide the janitor keeps them, because that revises the USER directive of 2026-11-03; then they are no longer redundant and the release after the D2 port keeps them. The janitor is putting the /goal quote to its owner and will report back.
- CHECK BEFORE PUBLISH (2026-11-04, standing gate): before every src commit and before publish, the orchestrator runs the full suite under Node 22 (/opt/homebrew/opt/node@22/bin/node) and Node 26 (/opt/homebrew/bin/node), the typecheck and a byte-for-byte dist rebuild. Known Node 26 failures outside any change: index-location-gaps.test.mjs:84 (harness: git beside Node 26), launcher-node.test.mjs:141 (undiagnosed, on TRDD-WSJZJBMS).
- WORKER RULE (2026-11-04): workers never pass --approver or any identity flag to trddgrep; a move made that way on TJ5EON8O wrote a false "by user" Approval-log line (corrected there).
- PUBLISH GATE (2026-11-04): before the export, every box of the TRDD-M6CXTR4L 'Reconcile before export' section is ticked, and the export step fails if README.md lacks 141, names 'trddgrep board', CHANGELOG.md cites TRDD-COME41V8, or the version is still 0.1.0.

## Approval log

- 2026-11-04T00:03:26+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T00:29:47+0100 — column → approval by user. USER directive 2026-11-04 ordered this work
- 2026-11-04T00:29:48+0100 — column → design. the design is the migration plan file
- 2026-11-04T00:29:48+0100 — column → design_ai_review. plan reviewed by adversarial review forks
- 2026-11-04T00:29:48+0100 — column → design_human_review. the plan waits for the USER decisions D1-D6
- 2026-11-04T00:35:34+0100 — column → blocked. waits for the USER answers to D1-D6 of the migration plan
- 2026-11-04: min-approval-requirement set back to none. Outside the ai-maestro harness the project Claude approves its own cards (governance-trdd-kanban), and the CLI refuses a generic write of mandated-by. The USER part is recorded as a decision blocker: the plan waits for the USER answers to D1-D6. The USER-only acts in it (D5, D6, P5) need the USER word under the global rules whatever the floor. The plan itself is not approved yet.
- 2026-11-04: blocker widened from D1-D6 to D1-D7 (probe token USER-ANSWERS-D1-D7-RECORDED) when decision D7 was added to the plan (42ca6bf); earlier log lines keep D1-D6 as recorded.
- 2026-11-04T11:03:54+0100 — column → design by main-agent@3-pillars-tasks-management. cleared by this session on the USER /goal of 2026-11-04, not by a USER answer: D1-D4 are session defaults, D5-D7 stay open Cleared blocked-by (--clear-blocker override).
- 2026-11-04T11:03:57+0100 — column → todo by main-agent@3-pillars-tasks-management. approved by this session under the USER /goal of 2026-11-04 (the USER has not reviewed the plan document); P1 runs as derived cards

## USER directives

- 2026-11-03: "this plugin is being developed to replace the scattered 3-pillars rules that were scattered between 3 different plugins (ai-maestro project scope, ai-maestro-plugin and ai-maestro-janitor). so you must move all the rules, skills and hooks/agents (if any) here, in this plugin. no more things left in other plugins that are related to the 3-pillars-rules. this plugin will be then installed at user scope, and all agents will have full access to the rules, the skills and the 4 tools of the 3-pillars system. in addition to a mod that we are going to create soon that will display the kanban board of the whole fleet."
- 2026-11-03: "so you can sendmessage to the janitor instance claude that you are going to move the files of the 3-pillars from the janitor plugin to this plugin."
- 2026-11-03: "yes, you have the permission to edit the rules. but remember that those files must be integrated in the plugin and copied/deployed in the rules folder of ~/.claude  every time the plugin is installed or updated."
- 2026-10-21 (USER ruling 3, quoted in design/specs/proposals/20261023-3-pillars-multiscope-workgroup-revision-plan.md): nothing is removed from the other plugins until this plugin is published on Emasoft/emasoft-plugins and installed at user scope.
- 2026-11-04, relayed by the janitor session (cross-session message, not typed in this session), verbatim: "the trddgrep as all the other tools must migrate in the 3-pillars plugin now. it will install them at user scope (in the path or symlinked in bin) when it will be installed, so they will be available globallly. what it needs me for? ask the claude of the 3-pillars plugin with sendmessage instead."
- 2026-11-04 (/goal, typed by the USER in this session), verbatim: "audit and check the whole plugin. identify errors, shoetcomings, design issues, etc. then publish and install it at user scope, and ensure that the redundant elements in the janitor are removed from the new janitor plugin version. coordinate with the janitor claude instance via sendmessage to make the transition happen without issues."

## Janitor coordination (provisional until the USER reviews the plan)

- Janitor session agrees with the order and lists its 3-pillars files: rules prrd-design-rules.md, trdd-design-tasks.md, universal-kanban.md; references prrd-design-rules-full.md, trdd-design-tasks-full.md, universal-kanban-3p300-columns.md; detectors trdd-drift.py, trdd-reminder.py, trdd-state-reconciliation.py, trdd-cross-card-blindspot.py, report-to-trdd-drift.py; hook on-session-start-trdd-state.py; library trdd_common.py; the trdd-* tests. Janitor card TRDD-8FYNVBWL (janitor repo).
- Marker of this plugin installed rules: first line <!-- 3-pillars-tasks-management:installed-rule version=X -->; janitor release N never overwrites or removes a file containing 3-pillars-tasks-management:installed-rule.
- SUPERSEDED 2026-11-04: Order: janitor release N (respects the marker; its five TRDD detectors and STATE hook stand down while 3-pillars-tasks-management@emasoft-plugins is enabled), then this plugin publish and user-scope install, then janitor release N+1 (drops its 3-pillars files and calls trddgrep --porcelain). No publish on either side without the USER. Releases are named the same way everywhere: janitor "3.9.0" = marker-skip and never-overwrite only, no stand-down; "N+1" (PROPOSAL pending the owner) = the janitor stops installing its three rules and three references only where this plugin is PRESENT; "the release after the D2 port" (PROPOSAL) = it stands down its five TRDD detectors and STATE hook only where PRESENT; harness (thin_harness) sessions are excluded until P0b.
- Must be kept by the moved detector: janitor TRDD-OEEH2W28 fixes (TERMINAL_COLUMNS lacks completed; check 4 on a never-shipped blocker), the 842a8835 test, the blocked-by DONE_COLUMNS hold that janitor TRDD-2V7OAUPE relies on.
- 2026-11-04 janitor session (cross-session, not the USER): for release N+1 it reaches this plugin trddgrep by an explicit path, under conditions accepted here: (1) only bin/trddgrep inside this plugin DATA dir is frozen, and the janitor derives the DATA dir name from the 3-pillars-tasks-management@<marketplace> key in enabledPlugins; (2) --version is checked on the explicit path too; (3) no candidate whose --version names this plugin means a loud failure, with no trdd_common fallback; (4) a transition: after D5, PATH plus the --version check becomes the primary lookup (the USER ruling relayed 2026-11-04 expects the tools on PATH); (5) how the janitor CI, which has no user-scope plugin install, gets the tool is answered in the frozen contracts. Janitor release N waits on its TRDD-90LAMQ8B (test failures that predate this work); its released version is 3.8.13.
- 2026-11-04 16:30 Janitor coordination, SHARED PRESENCE TEST (PROPOSAL pending the owner, endorsed by both sessions; NOT agreed 3.9.0 scope; the janitor reports recording the 3.9.0 scope on its TRDD-8FYNVBWL): evaluated at every SessionStart, cfg = $CLAUDE_CONFIG_DIR if set and non-empty else ~/.claude. PRESENT = <cfg>/plugins/installed_plugins.json is readable JSON with a key starting `3-pillars-tasks-management@` whose array holds an element with "scope": "user", AND <cfg>/settings.json does not set that key to false in enabledPlugins (a missing settings.json is not disabled). CANNOT TELL = the list missing, unreadable, not JSON, or plugins not an object, OR settings.json present but unreadable or not JSON: both sides leave the files alone. ABSENT = anything else readable. When PRESENT this plugin writes the user-dir rules and the janitor writes none of the three contested rule names or their reference names. When ABSENT the janitor takes back marker-stamped files of its own names, ALWAYS writing <name>.bak-<YYYYMMDD_HHMMSS±HHMM> first, and this plugin writes nothing to the user dir. Both sides write by temp file in the same directory plus rename. The janitor statements about its own take-back are 3.9.0 design intent, not verified current janitor behaviour. 3.9.0 will very likely change the trdd-design-tasks.md body; new sha256 values come with its build. Its release is blocked on the owner approval and its TRDD-90LAMQ8B (5 failures, 31 errors, not started). PUBLISH BLOCKER: this plugin installer today writes user-dir rules at ANY install scope (project, local, --plugin-dir); a fix is in progress (installer presence gate).
- 2026-11-04 16:10 Before listing a private repo in the public Emasoft/emasoft-plugins marketplace, check that marketplace's CI does not clone every listed source (a private source would break it); else use another marketplace.
- 2026-11-04 16:10 The write-verb data-loss claim is refuted (28 runs); the related move-gate defect is filed as TRDD-A56JNREB.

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
- Takeover: the migration plan section 4 (the Install and Backup lines) is authoritative: a by-name exception for governance-trdd-kanban.md, trdd-read-whole-card.md and governance-trdd-kanban-full.md; a backup before every overwrite of an edited or unmarked file, with the body hash in the marker line; version= is the plugin semver, overwrite only when newer; publish only after janitor release N is installed.
- References install to ~/.claude/rules-reference/ under their current names, with the marker; FULL REFERENCE lines point there.
- Uninstall: a command this plugin ships removes only files with its marker; no hook runs after an uninstall.
- The janitor worktree branch fix/prrd-bootstrap-init now only supplies text: 698782e4, 127926b5 and the governance-trdd-kanban.md edits are ported into this plugin rules/ when it is created; the worktree is removed only with the USER word.
- Superseded by the migration plan design/specs/proposals/20261104_001734+0100-3pillars-migration-plan.md (2026-11-04): the 4th tool is OPEN (decision D1: the earlier trddkanban answer conflicts with the relayed ruling that all the other tools migrate, and ai-maestro calls memgrep the 4th pillar tool); the PATH line above is PROVISIONAL (a stable shim in this plugin DATA dir, linked from ~/.local/bin only after the ai-maestro hand-over P3, a backup of the ai-maestro launchers and the USER word, decision D5).
- The migration plan is the authoritative design of this card; on any disagreement the plan wins over the lines above.
- Also superseded by the plan: the trdd_common line above. The janitor importers call trddgrep --porcelain only where path, id, column, zone and title suffice; the richer ones (STATE blocks, blocked-by, npt, eht, implementation-commits) call a new trddgrep show --json (plan phase P1).
