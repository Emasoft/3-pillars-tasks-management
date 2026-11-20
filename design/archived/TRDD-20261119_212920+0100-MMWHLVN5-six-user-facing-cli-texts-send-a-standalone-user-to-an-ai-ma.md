---
trdd-id: MMWHLVN5
title: six user-facing CLI texts send a standalone user to an ai-maestro server or cite ai-maestro issues
column: complete
status: archived
created: 2026-11-19T21:29:20+0100
updated: 2026-11-20T02:02:12+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T21:29:20+0100
implementation-commits: [5f5810b]
---

# six user-facing CLI texts send a standalone user to an ai-maestro server or cite ai-maestro issues

## Issue
Found while fixing TRDD-XMSRU7BZ (worker report reports_dev/fast-worker/xmsr/20261119_212125+0100-report-r3.md, lines re-read by the main session 2026-11-19). Six user-facing texts of this plugin still assume ai-maestro, against the self-contained order of TRDD-QOTJU5XU:
- `src/scripts/trddgrep.mjs` 1520 and 1526 (index takeover errors) and 2274 (index-verify help) tell the user to stop or rebuild an ai-maestro server with `yarn build && pm2 restart ecosystem.config.js --update-env`. A standalone user has no such server, and the cause they need is "another process using this index".
- `src/lib/trdd-doctor.ts` 661 (LEGACY-REFUSED-FOLDER) cites `Emasoft/ai-maestro-janitor#309` and "the owner ruled"; 838 (SCOPE-CONTRADICTS-PATH) cites `ai-maestro#163`.
- `src/lib/pillar/cli.ts` 723 (golden add refusal) says "not even the MANAGER may add one" and "an agent files a proposal instead"; a standalone project has no MANAGER role.
## Task
Reword each text so it names only this plugin and what the reader can do, keeping its meaning: the index texts say to stop every other process that has this index open, the two citations become plain reasons, and the golden refusal names the USER only. Add one test per changed message family that asserts the old wording is gone and the new is present.
## Acceptance
- [x] No user-facing text in src names ai-maestro, pm2, yarn build, the MANAGER role or an ai-maestro issue, checked by a grep over the built dist bundles, and each reworded message is pinned by a test.

## Approval log

- 2026-11-19T21:29:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T01:03:27+0100 — column → design by main-agent@3-pillars-tasks-management. the Task section holds the design: one wording rule per text.
- 2026-11-20T01:03:27+0100 — column → todo by main-agent@3-pillars-tasks-management. ready: blocks the publish of this plugin (self-contained order).
- 2026-11-20T01:03:27+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. the eight lines were re-read by the main session on 2026-11-19 (Notes); the worker re-locates them by text at HEAD 217a337.
- 2026-11-20T01:03:27+0100 — column → plan by main-agent@3-pillars-tasks-management. plan is the brief docs_dev/briefs/MMWHLVN5.md (gitignored copy; rules restated on this card below).
- 2026-11-20T01:03:28+0100 — column → dispatch by main-agent@3-pillars-tasks-management. fast-worker on haiku at high effort in worktree w-MMWHLVN5.
- 2026-11-20T01:03:28+0100 — column → dev by main-agent@3-pillars-tasks-management. worker running.
- 2026-11-20T02:02:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. texts reworded and pinned by tests (5f5810b); dist grep clean.

## Notes

2026-11-19 (main session, harness review of the XMSRU7BZ close): a sweep of every non-comment string literal in src (*.ts, *.mjs) for maestro, MANAGER, CHIEF-OF-STAFF, pm2, verify() and yarn build finds 7 lines: the 6 above plus src/scripts/trddgrep.mjs:1779, where the set refusal of an identity field ends with (ai-maestro#168); carry it here too. Not checked: the text of TRDD_IDENTITY_FORMS that message prints. No lint builder (src/lib/trdd-doctor.ts, src/lib/pillar/edit-guard.ts) tells a user to use a server, role or function of another product, which is the box of TRDD-XMSRU7BZ (archived).
2026-11-19 (main session, second sweep after the harness review of the XMSRU7BZ close): a grep over every non-comment line of src (template-literal continuation lines included, no same-line quote filter) for server, ORCHESTRATOR, ARCHITECT, INTEGRATOR, CHIEF, MANAGER, AID_AUTH, AMP, maestro and janitor adds one line: src/scripts/trddgrep.mjs:2275, the index-verify --all help text "(the server sweeps this 6-hourly)", which names a server this plugin does not run; carry it here. The other new hits stay: three say "no server" (trddgrep.mjs 578 and 2156, src/lib/pillar/cli.ts 1514), and src/lib/trdd-vocabulary.ts:342 is the identity value maestro (subject of TRDD-TJ5EON8O). In the two lint builders the wider list finds no message beyond trdd-doctor.ts 661 and 838. The scope is now 8 lines; the title keeps its first count of six.
2026-11-20 CORRECTION (main session, harness review): the moves from backburner to dev on 2026-11-20 were made in one burst. verify_assumptions rested on the 2026-11-19 re-read in the Notes, at an older commit, and the worker re-locates each line; plan was moved before the Plan section was appended. Merge order: TRDD-1GHIKENX changes src/lib/pillar/cli.ts too (another function) and merges first; this card's patch is re-applied after it with a dist rebuild. The golden refusal wording was changed after dispatch to 'only the USER adds a golden rule' and 'an agent asks the USER instead', without a flag, because the USER question on PRRD G14 (whether golden rules may be added directly) is open.
2026-11-20 main agent: the USER statement of 2026-11-20 (verbatim on TRDD-RJS52J9V) says golden rules come from the USER but the USER can ask the main agent to add one. So the planned golden refusal (only the USER adds a golden rule; an agent asks the USER instead) is too narrow. Before merge the wording becomes: a golden rule must come from the USER: add it with --user only when the USER asked for this rule (the requirements-drafts mod does it for a saved draft); a rule you derive yourself is silver. The test pins the new text.
2026-11-20 main agent, result: commit 5f5810b. The golden add refusal now reads: golden rules come from the USER — re-run with --user if you are the USER, or if the USER asked you to add this rule; a rule you derive on your own is silver (prrdgrep add silver). The worker's two extra test edits were accepted: prrdgrep-golden-guard gets ADD_GUARD, because the edit, promote and demote refusals keep their own text, and prrd-meta-block line 968 pins the new add text. Checked in main: build, typecheck and check:dist exit 0; run alone mmwhlvn5-texts 8/8, prrdgrep-golden-guard 8/8, prrd-meta-block 131/131, prrd-add-edit 54/54, index-resilience 3/3, scope-classifier 4/4. A grep of the four dist bundles finds no MANAGER and one ai-maestro, in a code comment. Limit: the SCOPE-CONTRADICTS-PATH test sees only the part of the message lint prints on screen, so its full sentence is pinned in the bundle text. Left for TRDD-RJS52J9V increment 2: the edit, promote and demote refusals (src/lib/pillar/edit-guard.ts and the tier flip in src/lib/pillar/cli.ts) still say an agent files a proposal instead. Full suite not run.

## Plan (2026-11-20)

Wording rules, one per text (main session): the two index takeover errors and the index-verify help replace the yarn build and pm2 advice with 'Stop every other process that has this index open, then run the command again.'; the index-verify --all help loses '(the server sweeps this 6-hourly)'; the set identity refusal loses '(ai-maestro#168)'; LEGACY-REFUSED-FOLDER loses 'Emasoft/ai-maestro-janitor#309' and 'the owner ruled' and keeps the rule as a plain statement; SCOPE-CONTRADICTS-PATH loses '(ai-maestro#163)'; the golden add refusal says 'only the USER adds one, with --user' and 'an agent asks the USER instead'. Only the named words change. Tests: one per message family triggered from the CLI, plus one over the four dist bundles asserting pm2, ai-maestro#, ai-maestro-janitor#, yarn build, server sweeps and 'not even the MANAGER' are absent.
