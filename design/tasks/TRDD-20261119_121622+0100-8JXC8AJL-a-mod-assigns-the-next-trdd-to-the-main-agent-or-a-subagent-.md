---
trdd-id: 8JXC8AJL
title: a mod assigns the next TRDD to the main agent or a subagent with a default model and effort per column
column: todo
status: tasked
created: 2026-11-19T12:16:22+0100
updated: 2026-12-23T07:10:59+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T12:16:22+0100
npt: [SD945Q0A]
implementation-commits: [90a8c9c]
derived-trdds: [TRDD-SD945Q0A]
depends-on: [TRDD-SD945Q0A]
blocked-by: []
---

# a mod assigns the next TRDD to the main agent or a subagent with a default model and effort per column

## USER order (2026-11-19, 12:12 local, verbatim; typed into a worker's transcript view and recovered from it)

```text
- 1 mod that enforce the kanban assign of the next TRDDs to the main agent or the subagents (if no external system of identification and approval is present and interfaced, otherwise it will follow first the MANAGER role and CHIEF-OF-STAFF role agents instructions). For the normal case where only subagents are used, assign to each column a default model and effort. I don't remember the full list of columns for the kanban progress of the TRDDs, but assign the default to the columns following approximately this schema:

 - ELABORATE REQUIREMENTS of TODOs columns --> you (main claude agent, xhigh effort)
 - READ/WRITE TRDDs and SPECS --> you  (main claude agent)
 - RESEARCH/MEASURE/VERIFY related columns --> haiku subagent medium effort
 - PLANNING/DESIGN/ORCHESTRATE related columns --> you  (main claude agent, high effort)
 - IMPLEMENTATION / CODE WRITING related columns -->  haiku subagent high effort
 - TESTING related columns --> haiku subagent medium effort
 - TESTS RESULTS/EVAL/DEBUGGING related columns --> opus subagent high effort
 - REVIEWING related columns --> you  (main claude agent, xhigh effort)
 - SECURITY related columns --> you  (main claude agent, max effort)
 - BUILD/PUBLISH/DEPLOY/CI/CHORES related columns --> haiku subagent medium effort
 etc. (i forgot surely some column category, i leave it to you)
```

## Task
Build a mod, shipped by this plugin, that assigns the next workable TRDD to the main agent or to a subagent, using a default model and effort per kanban column. The column list is VALID_COLUMNS in src/lib/trdd-vocabulary.ts (line 184: DEFAULT_STATUSES plus BRACKET_COLUMNS). Map every column to one of the USER's groups above, adding groups for the columns the schema does not cover. Only the mods-expert-developer agent develops it (USER rule of 2026-11-19).
When an external identity and approval system is pinned (for example the guarantor contract of TRDD-BKF4CA49, whose P0 spec still waits for the USER's approval), the mod follows the MANAGER and CHIEF-OF-STAFF agents' instructions first, and the table only fills the gaps.

## Acceptance
- [ ] A per-column default table covers every column of VALID_COLUMNS; columns that need no agent (terminal, blocked, human review) are marked so.
- [ ] With no external system, the next TRDD is assigned to the main agent or to a subagent with the table's model and effort, and the assignment is written to the card through trddgrep.
- [ ] With an external system pinned, MANAGER and CHIEF-OF-STAFF instructions take precedence over the table.
- [ ] The table is a mod setting the USER can edit, and the mod can be switched off.
- [ ] Tested live by the mods-expert-developer agent.

## Approval log

- 2026-11-19T12:16:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:30:41+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. plan written; step 0 live probe dispatched to the mods-expert-developer agent
- 2026-11-19T21:52:25+0100 — column → plan by main-agent@3-pillars-tasks-management. step 0 measured (a), (b) and (d); (c) stays open, so the plan drops the main-agent turn.step rewrite
- 2026-11-19T21:52:25+0100 — column → dispatch by main-agent@3-pillars-tasks-management. the Plan section holds steps 1 to 3; step 1 is pure logic and rests on none of the open items
- 2026-11-19T22:07:53+0100 — column → dev by main-agent@3-pillars-tasks-management. step 1 (the per-column table and assignment logic in hooks/kanban-assign/logic.ts with its test) is with the mods-expert-developer agent at haiku, high
- 2026-12-09T06:18:01+0100 — column → todo. 2026-12-09: no worker is on it. Step 1 is done (90a8c9c) but steps 2 and 3 are not built, 0 of 5 boxes are ticked, and box 3 waits on TRDD-BKF4CA49 which has no code. dev claimed activity that is not happening; the card goes back to todo, next action step 2 (the wiring). Facts checked on the full card by the main agent.
- 2026-12-09 — correction by the main agent: the move to todo above says the facts were checked on the full card by the main agent. They came from a worker's whole-card report plus the main agent's phrase searches and its own recount of the acceptance boxes afterwards (this card: see the next recount line in the commit); the reasons stand but the attestation was too strong.

## Design (2026-11-19)

2026-11-19 — main agent, the per-column default this session now uses by hand (dogfood), mapped from the USER's categories quoted above onto the 22 columns. It is a default the USER may change.
todo (elaborate requirements): main agent, xhigh. design, plan, dispatch (planning, design, orchestration): main agent, high. Reading or writing TRDDs and specs: main agent.
verify_assumptions, and spikes or research in any column: subagent, haiku, medium. dev (implementation, code writing): subagent, haiku, high. testing: subagent, haiku, medium.
failed, and test results, eval or debugging: subagent, opus, high. design_ai_review and ai_review (reviewing): main agent, xhigh. Any card with task-type security: main agent, max.
publish, deploy, CI and chores: subagent, haiku, medium. published and live (resting states after a release), backburner, approval, design_human_review, human_review, live_auditing, blocked, superseded and the terminal columns are assigned to no subagent: they wait for a person, a blocker, or nothing.
A mod is built only by the mods-expert-developer agent (PRRD G53.1), started with the model and effort of its column. When an external identity and approval system is interfaced, its MANAGER and CHIEF-OF-STAFF agents decide first and this table is only their default. The worker protocol used meanwhile is docs_dev/fanout/protocol.md (gitignored scratch; this section is the record).
Main agent, mod shape from the docs read in reports/fast-worker/20261119_191020+0100-mod-api-for-DWX70ZX6-8JXC8AJL.md (nothing run yet): the mod reads the board with $.process.run([trddgrep, next, --porcelain]) and the card's column; the per-column table is a userConfig field (JSON, default the table above) plus enabled (boolean). Main-agent cards: the mod tells the model through $.prompt.submit (or prompt.context) which card is next and that it is the main agent's; it does not set the main agent's model or effort, because step 0 (c) of reports_dev/mods-expert-developer-agent/20261119_214518+0100-8jxc-step0-probe.md left open whether a turn.step rewrite reaches the main agent's own request. Subagent cards: an agent.spawn hook rewrites model, and subagentType to one of the agent types the mod registers with $.agent.register, one per model and effort pair of the table (AgentSpec has effort and model; AgentSpawnArgs has no effort field). After a spawn the mod records the assignment on the card with trddgrep (assignee and a dated line). With an external identity system pinned (TRDD-BKF4CA49, not built), the mod does not rewrite a spawn whose card carries an assignment proof, and the table only fills gaps. Effort through a registered AgentSpec is inferred from the types and needs a live probe by the mods-expert-developer agent before the build.

## Notes

- 2026-11-19 (main session, from TRDD-SD945Q0A, 86454a0): the mod reads trddgrep next --porcelain. Row: path (absolute) TAB id TAB column TAB zone TAB unblocks TAB title; 6 fields, not porcelainRow's 5; the title is last and whole. The 5th field is the unblocks count, not an ordinal rank; the row order is the rank. The default --limit 20 caps the rows too (the note goes to stderr), so the mod passes --limit 0 to see every workable card. An empty queue prints nothing on stdout, a NOTHING IS READY line on stderr, exit 0.
- 2026-12-07 main agent: related owner order TRDD-I6XT3XZG (design and plan only by the main agent or an expert, each reviewed by another expert) and its child TRDD-HHU5M5AF (domain to expert map). This mod's per-column assignment must follow it.

## Plan (2026-11-19)

Main agent, 2026-11-19 21:35. Built by the mods-expert-developer agent only (PRRD G53.1), in hooks/kanban-assign/ of this repository, one increment per dispatch, each verified and handed back uncommitted; the main agent reads the diff and commits. Npt SD945Q0A is complete (86454a0), so the porcelain row is fixed.
Step 0, verify_assumptions (live probe, no repository write): (a) an agent type registered with $.agent.register whose AgentSpec carries model haiku and effort high spawns a subagent whose transcript shows that model and effort; (b) an agent.spawn hook can rewrite model and subagentType of a spawn; (c) a turn.step rewrite with no agentId changes the main agent effort, or it cannot; (d) $.process.run can run this plugin bin/trddgrep by absolute path from a mod. Each answer is a measured transcript line; an unmeasured one stays open and the design drops the part that rests on it.
Step 1, pure logic (hooks/kanban-assign/logic.ts plus a test file): the default table as data, one row per value of VALID_COLUMNS (27) with who (main, subagent or none), model and effort, plus the task-type security override (main, max); parseNextRow for the 6-field porcelain row; assignmentFor(card) returning the row; validateTable for a USER-edited table (unknown column, unknown model, effort outside low to max are refused with a message). Test: every VALID_COLUMNS value has a row, read from src/lib/trdd-vocabulary.ts, so a new column fails the test.
Step 2, wiring (hooks/kanban-assign/register.ts, hooks/index.ts, .claude-plugin/plugin.json): userConfig kanbanAssignTable (JSON, default the table) and the on/off switch the other mods use (sw-mod-kanban-assign in hooks/tests/switches.test.ts); at turn start the mod runs bin/trddgrep next --porcelain --limit 0 and adds one prompt.context line naming the first workable card, its column and its assignment; an agent.spawn hook reads TRDD-<id> in the spawn prompt, looks up that card column, and rewrites the spawn to the registered agent type of its model and effort (only the parts step 0 proved); after a rewritten spawn it runs bin/trddgrep set <id> assignee and append a dated line naming model and effort.
Step 3, live test in a probe session with this plugin loaded: a spawn naming a dev card runs on haiku high, one naming a failed card on opus high, a todo card gets a main-agent context line, the switch off leaves spawns untouched, a malformed table is refused with its message. Acceptance box 3 (external MANAGER and CHIEF-OF-STAFF first) waits on TRDD-BKF4CA49, which has no code yet: until then the mod states in its README line that no external system is detected, and box 3 stays open.

## Results (2026-11-19)

Step 0, one probe run 2026-11-19 about 20:33Z (report reports_dev/mods-expert-developer-agent/20261119_214518+0100-8jxc-step0-probe.md; the (c) rows re-read by the main session in 8jxc-probe/evidence.jsonl). (a) MEASURED: a type registered with $.agent.register with model haiku and effort high ran on haiku at effort high (its turn.step and transcript rows), and a sonnet/low control ran on sonnet at low, so the spec is applied, not inherited. (b) MEASURED: an agent.spawn hook rewrote a general-purpose haiku spawn to a registered type on sonnet, and the subagent ran on sonnet; a registered type with no effort ran at the parent effort. (c) OPEN: a turn.step rewrite with no agentId to sonnet and low got responses whose usage model is claude-sonnet-5-5 on both steps, but of the 3 main-transcript rows that turn added, 2 say haiku and medium and 1 says sonnet and low, with no row-to-step mapping, and nothing on the response side shows effort. So the mod does not set the main agent model or effort; a main-agent card gets only a context line. (d) MEASURED on a scratch corpus with no PRRD only: $.process.run of bin/trddgrep next --porcelain --limit 0 by absolute path, exit 0, 2 rows, empty stderr. Side findings: SubagentStop fires for engine-internal agents whose transcript file does not exist, so a mod reading it must tolerate ENOENT; the probe CLI runs added the scratch corpus to ~/.claude/3-pillars/corpora.json (entry read by the main session), left for the USER.

## Results

2026-11-19 step 1 done in 90a8c9c: hooks/kanban-assign/logic.ts (DEFAULT_TABLE, security override, parseNextRow, validateTable), the kit test hooks/tests/kanban-assign-logic.test.ts (23/23 in a scratch copy by the mods-expert-developer agent; claude plugin test has no file filter, so not run in the real tree) and the drift guard tests/kanban-assign-columns.test.mjs (1/1, run by the main session); typecheck:hooks exit 0 on the real tree. Decisions recorded in the commit: published and live none, a main row has an effort and no model, a security card in a none column stays none. Next: step 2, the wiring (events, trddgrep calls, spawn rewrite), by the mods-expert-developer agent.
