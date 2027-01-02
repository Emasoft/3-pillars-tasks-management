# 3-pillars asset inventory (read-only) — 2026-11-04

Scope: every 3-pillars asset (TRDD cards, PRRD, specs, kanban-as-TRDD-view) in ai-maestro-janitor, ai-maestro-plugin, the ai-maestro project, and the installed copies under ~/.claude. Target plugin = `3-pillars-tasks-management` 0.1.0 (has `bin/` + `dist/` + `src/` for trddgrep/prrdgrep/specgrep, `hooks/hooks.json` = only a SessionStart `ensure-deps.sh`; no `rules/`, no `skills/`, no spec copy; not installed — `claude plugin list` shows no entry).
Markers: ✓ VERIFIED = read/measured this session; ? INFERRED = not confirmed.
Relation: direct / mixed (3-pillars + other content) / consumer (uses cards, not a pillar asset itself).

Baseline plan cross-check: the revision plan (§4 header) cites the "Rule ownership" inventory as "? INFERRED, not re-read"; its source is `~/.claude/plans/zesty-percolating-tide.md` lines 43-66. Verified against the trees below: the janitor does ship the 3 IND rules + refs via `rules_installer.py` ✓; harness agents skip it (`thin_harness`, on-session-start.py:957, 1240, 1283, 1301) ✓; overlays are seeded by `lib/agent-rules-seed.ts` ✓; governance-trdd-kanban.md / -full / trdd-read-whole-card.md have no source repo (no stamp, no marker) ✓.

## "The 4 tools" — sources disagree (see Open Questions)

- zesty plan line 14 (USER answer): "4 binaries: trddgrep, prrdgrep, specgrep, plus a new `trddkanban`. memgrep stays with the janitor." `trddkanban` is NOT built (plan §5.4).
- ai-maestro `install-messaging.sh:841`: "memgrep (the 4th pillar tool — the memory-system grepper)", built with cargo from the janitor's `scripts/memgrep`.
- `rules/aimaestro/aimaestro-pillar-cli-usage.md` title names trddgrep/prrdgrep/specgrep/memgrep, and says "No `kanban` CLI, board=`trddgrep`".

## 1. ai-maestro-janitor (checkout 3.8.13 @ 8ffbbe8e; cache 3.8.13 installed)

| Path (repo-relative) | Kind | Purpose | Relation | Reaches agents via | Loaded by | Depends on it / notes | Harness-only? |
|---|---|---|---|---|---|---|---|
| rules/trdd-design-tasks.md (156 L, 1385 w) | rule | TRDD v2 format, scopes, columns, STATE block | direct | `rules_installer.install_rules` (SessionStart) → `~/.claude/rules/`, stamped | all non-harness sessions | test `_IND_RULES` (test_rules_installer.py:281) asserts it exists with marker + guard; ai-maestro `CROSS_REPO_CONTRACT` pins it citing `aimaestro-trdd-approval.md` and `aimaestro-manager-approval-defaults.md` by name; cites janitor code `trdd-drift.py::review_after_epoch`, `::evaluate_unblock_when`; carries the janitor INERT guard tied to janitor DATA | universal base; step 15 + layering note name the overlays |
| rules/prrd-design-rules.md (110 L) | rule | PRRD format, G/S tiers, citation grammar | direct | same | same | `_IND_RULES`; CROSS_REPO_CONTRACT → `aimaestro-prrd-governance.md`; the "Authority" table and G1.1 baseline are harness-flavoured; points at get-prrd.py/prrd-edit.py/findprrd.py (ai-maestro-plugin scripts) via the full ref | mostly universal |
| rules/universal-kanban.md (118 L) | rule | board = view over TRDDs, 22 columns | direct | same | same | `_IND_RULES`; CROSS_REPO_CONTRACT → `aimaestro-kanban-multiagent.md`; points at `rules/references/universal-kanban-3p300-columns.md`; cites spec 3.0.0 (spec is now 4.0.0, zesty drift list) | universal except the layering note |
| rules/references/trdd-design-tasks-full.md (1020 L, 7646 w) | rule ref | on-demand full TRDD reference | direct | `install_references` → `DATA/rules-reference/` | read on demand | path hard-coded in the rule text; marker present | universal |
| rules/references/prrd-design-rules-full.md (469 L) | rule ref | full PRRD reference | direct | same | same | marker present | mixed (proposal queues, MANAGER) |
| rules/references/universal-kanban-3p300-columns.md (20 L) | rule ref | normative meaning of 5 new 3.0.0 columns | direct | same | same | cited by universal-kanban.md | universal |
| rules/janitor-footprint.md | rule | what the janitor creates | mixed | installer | all | names the 3 governance rules as janitor-shipped (text must change after a move) | universal |
| rules/janitor-heartbeat-protocol.md | rule | cron-fire token handling | none (a stale-TRDD detector is just one of the detectors) | installer | all | — | — |
| scripts/lib/rules_installer.py (486 L) | installer | copy rules/refs, version stamp, forward-only, orphan cleanup by marker | mixed (installs all 9 janitor rules) | SessionStart + daemon.py:92 | all non-harness sessions | `PROVENANCE_MARKER = "ai-maestro-janitor:installed-rule"`; `should_install`: an UNSTAMPED same-name file is overwritten | — |
| scripts/hooks/on-session-start-trdd-state.py (422 L) | hook (SessionStart) | inject in-flight TRDD STATE digest on resume/compact | direct | hooks.json SessionStart #2 | all sessions with janitor | imports trdd_common; tests test_trdd_state_hook.py | universal |
| scripts/hooks/pre-compact-handoff.py / post-compact-resume.py | hooks (PreCompact/PostCompact) | copy ≤3 in-flight TRDD STATE blocks into the handoff | mixed (handoff + TRDD) | hooks.json | all | own `_UID_RE`/`MAX_TRDDS`; post-compact imports trdd_common | universal |
| scripts/lib/trdd_common.py (1826 L) | lib | TRDD parse, scope roots, 5 reconciliation checks | direct | imported | — | imported by dispatch.py, fleet_status.py, findings_cli.py, ticket_proposal.py, issue_catalog.py, jev_compaction_lane.py, post-compact-resume.py, on-session-start-trdd-state.py, 5 detectors; tests test_trdd_common*.py, test_trdd_scopes.py | **cannot leave the janitor without breaking it**; must keep up with the card format |
| scripts/detectors/trdd-drift.py (675 L) | detector | stale active cards; review-after / unblock-when | direct | dispatch.py:91 (3600 s), userConfig `trdd_drift_interval`, `trdd_staleness_days`, `trdd_path` | heartbeat | the rule text cites it as the implementation | universal |
| scripts/detectors/trdd-reminder.py (247 L) | detector | reminder of active cards | direct | dispatch.py:92, `trdd_reminder_interval` | heartbeat | — | universal |
| scripts/detectors/trdd-state-reconciliation.py (882 L) | detector | shipped-but-open drift vs git tags | direct | dispatch.py:101 | heartbeat | — | universal |
| scripts/detectors/trdd-cross-card-blindspot.py (436 L) | detector | open cards on one defect blind to each other | direct | dispatch.py:106 | heartbeat | — | universal |
| scripts/detectors/report-to-trdd-drift.py (331 L) | detector | decision report with no TRDD | direct | dispatch.py:93 | heartbeat | enforces rule step 11 | universal |
| scripts/detectors/design-tracked.py (195 L) | detector (fixing) | keep `design/` git-tracked | direct | dispatch.py:446 | heartbeat | plan says :40 must skip a non-corpus design/ (DD2 EHT) | universal |
| scripts/detectors/dirty-tree.py | detector | excludes janitor-authored `design/proposals/TRDD-*.md` | consumer | heartbeat | — | `_PROPOSAL_PREFIX` | — |
| scripts/lib/ticket_proposal.py (521 L) + ticket-dispatch.py, issue_catalog.py | lib | janitor authors proposal TRDDs for tickets | consumer (writes cards) | detectors + skills janitor-support-open/work-ticket | — | must follow the card format | universal |
| scripts/lib/memory_scopes.py `resolve_local_design_dir*`, `sync_local_design_mirror` (L656-735+) | lib (SessionStart) | LOCAL `design/` path and mirror into DATA/local-design-mirror | direct | on-session-start.py:1333 | non-harness sessions | coupled to the LOCAL-root decision (plan J = TRDD-UFQUF21L); test_local_design_mirror.py | universal |
| scripts/dispatch.py `_all_folders_columns` (~L3920) | lib | column lookup across design folders | consumer | heartbeat | — | uses trdd_common | — |
| skills/janitor-support-open-ticket, -work-ticket | skill | ticket → proposal TRDD flow | consumer | plugin skill load | all | — | — |
| skills janitor-resume / handoff-and-clear | skill | mention STATE blocks | mixed (minor) | plugin skill load | all | — | — |
| scripts/memgrep (Rust) | CLI | memory grep | none, unless memgrep is counted as "the 4th tool" | built with cargo by ai-maestro's installer script | all | — | — |
| ~73 tests (`tests/test_trdd_*`, test_design_tracked, test_report_to_trdd_drift, test_rules_installer...) | tests | — | direct | — | — | — | — |

Caps: test_rules_installer.py:409 `_RULES_FLOOR_CAP_BYTES = 53_700` (installed rules total), `_SINGLE_RULE_CAP_BYTES = 12_000`. Taking the 3 IND rules out frees room under the janitor cap, and `_IND_RULES` goes red (the janitor's own change).
Agents (janitor-repair/security/memory agents) only mention TRDDs in passing — relation none.

## 2. ai-maestro-plugin (checkout 3.2.6; NOT enabled in ~/.claude/settings.json)

| Path | Kind | Purpose | Relation | Reaches agents via | Loaded by | Depends on it / notes | Harness-only? |
|---|---|---|---|---|---|---|---|
| scripts/prrd-trdd/prrd_lib.py (742 L) | lib | stdlib parser for PRRD/TRDD frontmatter | direct | called by skills | — | resolver needs it (`has_pillars`) | universal code |
| scripts/prrd-trdd/get-prrd.py (131) / findprrd.py (171) | script | read/search PRRD rules | direct | skills ama-prrd-get/-find | — | prrdgrep covers the same ground | universal |
| scripts/prrd-trdd/prrd-edit.py (317) | script | mutate PRRD; MANAGER gate through AID_AUTH | direct | ama-prrd-edit, team-governance | — | AID_AUTH check | gate is harness-only; `--user` gives universal use |
| scripts/prrd-trdd/findtrdd.py (280) / kanban.py (367) | script | find cards / render board | direct | ama-trdd-find, ama-kanban-render | — | trddgrep covers most of it | universal |
| scripts/prrd-trdd/amama_proposal_approvals.py (380) | script | batch approve/refuse with 4 zones incl. `refused/` | direct | ama-proposal-approvals | — | the `refused/` folder contradicts the current rule (refused is a column) | harness-flavoured |
| scripts/prrd-trdd/bootstrap_design.py (83) | script | create the design/ tree incl. `refused/` | direct | skills | — | overlaps `prrdgrep init` (07a2d6f) | universal |
| scripts/prrd-trdd/resolve_pillar_scripts.sh (71) | resolver | find the prrd-trdd dir: env var, own dir, else cache glob `*/ai-maestro-plugin/*/scripts/prrd-trdd` | direct | sourced by skills and **role plugins** | — | **used by ai-maestro-autonomous-agent 1.7.0 and ai-maestro-visual-communicator-plugin 1.6.0 (cache)**; moving the scripts breaks rung 3 | — |
| skills/ama-trdd-find, -update, -write | skill | find/edit/author TRDDs | direct | plugin skill load | ? INFERRED harness agent workdirs only (plugin not enabled at user scope; ai-maestro/.claude/settings.json has no enabledPlugins) | resolver ×5 each | mostly universal content |
| skills/ama-trdd-transition (+10 refs) | skill | role-gated column transitions | direct | same | same | references `prrd-design-rules.md`, `trdd-design-tasks.md` are **pointer stubs** (39/42 L), not copies; 212 harness terms | harness-only |
| skills/ama-trdd-server (+1 ref) | skill | server-mediated TRDD CLI `aimaestro-trdd.sh` | direct | same | same | needs the ai-maestro server | harness-only |
| skills/ama-prrd-get, -find | skill | read/search PRRD | direct | same | same | — | universal |
| skills/ama-prrd-edit, -propose | skill | mutate / propose PRRD changes | direct | same | same | MANAGER/COS routing | harness-only (routing) |
| skills/ama-kanban-render | skill | read-only board | direct | same | same | — | universal |
| skills/ama-proposal-approvals | skill | batch approvals | direct | same | same | describes `refused/` (zesty drift list) | harness-flavoured |
| skills/team-kanban (+2 refs) | skill | team kanban through `aimaestro-teams.sh` (GitHub sync) | mixed | same | same | server API | harness-only |
| skills/team-governance (+2 refs), commands/team-governance.md | skill/cmd | teams and titles; uses prrd-edit.py | mixed | same | same | — | harness-only |
| skills/planning | skill | markdown planning files | none | — | — | — | — |
| hooks/hooks.json, ai-maestro-hook.cjs, directory-guard.cjs | hooks | session tracking, directory guard | none | — | — | 0 / 1 incidental mention | — |
| tests/test_prrd_trdd_pillars.py, test_prrd_write_lock.py, test_prrd_atomic_write.py | tests | — | direct | — | — | would move with the scripts | — |

No `rules/` and no `agents/` folder in this plugin ✓.

## 3. ai-maestro project (~/ai-maestro)

| Path | Kind | Purpose | Relation | Reaches agents via | Loaded by | Depends on it / notes | Harness-only? |
|---|---|---|---|---|---|---|---|
| rules/aimaestro/aimaestro-trdd-approval.md (1071 L, 9279 w) | overlay | approval tiers, transition authority, scopes | direct | `lib/agent-rules-seed.ts` `ensureAgentRules` → `<workdir>/.claude/rules/`, 0444, restored to shipped bytes | harness agent workdirs | `EXPECTED_OVERLAY_SET` + `CROSS_REPO_CONTRACT` (tests/unit/aimaestro-overlay-filename-contract.test.ts:33-60) | harness-only |
| rules/aimaestro/aimaestro-kanban-multiagent.md (160 L) | overlay | multi-agent board, 3 kanbans | direct | same | same | same | harness-only |
| rules/aimaestro/aimaestro-prrd-governance.md (75 L) | overlay | PRRD authority matrix, AID_AUTH | direct | same | same | same | harness-only |
| rules/aimaestro/aimaestro-manager-approval-defaults.md (355 L) | overlay | MANAGER exempt/non-exempt ops | mixed (governance) | same | same | in CROSS_REPO_CONTRACT | harness-only |
| rules/aimaestro/aimaestro-pillar-cli-usage.md (137 L) | overlay | canonical CLI docs, verb tables, exit codes | direct | same | same | in EXPECTED_OVERLAY_SET (USER ruling 2026-09-13), not in CROSS_REPO_CONTRACT; describes ai-maestro's own `scripts/*grep.mjs` | marked HARNESS-ONLY but describes universal CLIs |
| rules/aimaestro/aimaestro-agent-rules.md (40 L) | overlay | harness operating rules | none (1 mention) | same | same | in EXPECTED_OVERLAY_SET | harness-only |
| .claude/rules/aimaestro-{trdd-approval,kanban-multiagent,prrd-governance,manager-approval-defaults}.md | seeded copies | — | direct | git-tracked in this repo | sessions in the ai-maestro checkout | byte-identical to rules/aimaestro ✓; agent-rules.md and pillar-cli-usage.md are NOT present here (asymmetry, not explained) | — |
| lib/agent-rules-seed.ts (204 L) | seed code | seeds every `rules/aimaestro/*.md` (readdir + `.endsWith('.md')`) | mixed | called by agent-invariants.ts:105 (watchdog), agents-transfer-service.ts:1141 | ai-maestro server | `DEP_RULE_MARKER = 'ai-maestro:installed-dep-rule'` | server |
| lib/pillar/*.ts (19 files) | CLI lib | index, store, edit, environment | direct | scripts/trddgrep.mjs etc. | ~/.local/bin launcher + server | **already-diverged duplicate** of plugin src/lib/pillar: 7 identical, 9 differ (cli, edit-guard, edit, index-db, index-open, index-verify, kinds, state-dir, user-design-root), 3 only in ai-maestro (dag, index-orphans, index-schema-digest), 3 only in the plugin (index-decision, prrd-init, registry); plan §5.5 | universal + server |
| lib/trdd-*.ts (15), kanban-index.ts, kanban-field-authority.ts | lib | card store/create/authz/doctor/watchdog | direct | server + CLIs | server | trdd-authz pulls in the harness (zesty: 84 modules) | mixed |
| scripts/trddgrep.mjs, prrdgrep.mjs, specgrep.mjs, pillars-lint.mjs, reap-pillar-index.mjs, trdd-doctor.mjs, trdd-watchdog.mjs, trdd-extrefs.mjs, gen-specs.mjs | CLIs | the ai-maestro copies of the tools | direct | `scripts/pillar-cli` launcher, installed by install-messaging.sh:819-838 | all sessions on PATH | — | universal + harness extras |
| scripts/pillar-cli (6568 B) | launcher | dispatches on its own name into the ai-maestro install-root | direct | copied to ~/.local/bin/{trddgrep,prrdgrep,specgrep} | all | **the PATH copies (6754 B) are stale vs this file and point at ai-maestro, not at the plugin's bin/** | — |
| scripts/aimaestro-trdd.sh, amp-kanban-*.sh, app/api/trdd/* | server CLI/API | server-mediated TRDD ops | direct | harness | harness agents | ama-trdd-server and ama-* write skills call it | harness-only |
| design/specs/3-pillars-spec.md (4.0.0, 746 L) | spec | the normative spec | direct | read on demand | — | **only copy; the plugin's design/specs/ holds only proposals/** | universal + 3P-BND harness clauses |
| ~35 tests referencing lib/pillar or the *grep scripts | tests | — | direct | — | — | zesty: 7 import harness modules, 8 read the live corpus | — |

rules/aimaestro-hooks/assistant-fs-containment-guard.sh, .claude/rules/{lessons-verification,prevent-subagents-to-write-outside,SCENARIOS_TESTS_RULES}.md, .claude/skills/ (empty): relation none.

## 4. Installed copies under ~/.claude

| Installed path | Source | State | Relation |
|---|---|---|---|
| ~/.claude/rules/trdd-design-tasks.md (stamp 3.8.2) | janitor rules/ | == cache 3.8.13 copy; **checkout differs by 1 line** (step 11 "reports/ git-tracked" — commit 010be429, not in a release yet) → the installed copy is correct for the released version | direct |
| ~/.claude/rules/prrd-design-rules.md (3.5.0), universal-kanban.md (3.8.2) | janitor | == checkout and cache | direct |
| DATA/rules-reference/trdd-design-tasks-full.md | janitor refs | == cache 3.8.13; checkout differs by 2 lines (same reports/ edit, unreleased) | direct |
| DATA/rules-reference/prrd-design-rules-full.md, universal-kanban-3p300-columns.md | janitor refs | == checkout apart from the stamp line | direct |
| DATA/rules-reference/markdown-memory-recall-full.md, commit-discipline-full.md | janitor | — | none |
| ~/.claude/rules/governance-trdd-kanban.md (1422 w) | user-authored, no repo, no stamp/marker | zesty drift: says 18 verbs, describes the removed write gate | direct (harness-only parts flagged inline) |
| ~/.claude/rules-reference/governance-trdd-kanban-full.md (7305 w) | user-authored | sections: pipeline-drain, 2× HARNESS-ONLY, lifecycle, Parts A/B/C/D, EXEMPT ops; zesty: B, C, D harness-only | direct |
| ~/.claude/rules/trdd-read-whole-card.md (291 w) | user-authored | — | direct |
| ~/.claude/rules/plans-in-design-folder.md, reports-and-memory.md, turn-protocol-and-review.md, delegation-and-orchestration.md | user-authored | mention TRDDs/design/ | mixed (keep where they are) |
| ~/.claude/rules/janitor-footprint.md | janitor | names the 3 governance rules | mixed |
| ~/.local/bin/{trddgrep,prrdgrep,specgrep} (6754 B) | ai-maestro pillar-cli (marker ×5) | stale; resolve the ai-maestro install-root | direct |
| ~/.cargo/bin/memgrep | janitor Rust source | — | the "4th tool" question |
| USER cards: DATA/design/ (janitor DATA) | `userDesignRoot()` rung (b) | plan DD6: moves to ~/.claude/3-pillars/design/ only after ruling 3 | direct |
| Role-plugin skills in cache: architect `amaa-prrd-trdd-kanban`, autonomous `ai-maestro-autonomous-prrd-trdd-kanban`, maintainer `maintainer-aimaestro-trdd`, `maintainer-prrd-trdd-kanban`, `maintainer-trdd-adr`, visual-communicator `prrd-trdd`, `amvcp-editor-kanban` | 5 other role plugins (not in the 3 named) | not inventoried in depth | direct; outside the directive's 3 plugins |

## Risks (moves that would break things, and duplicates that already differ)

1. **Janitor installer clobber.** `should_install` overwrites any UNSTAMPED same-name file. If the 3-pillars plugin installs `trdd-design-tasks.md` / `prrd-design-rules.md` / `universal-kanban.md` into ~/.claude/rules under the same names while the janitor still ships them, the janitor overwrites them at every session start. The janitor has to stop shipping them first, or the plugin has to use new names.
2. **Orphan copies stay.** The janitor removes marker files only from dirs that are no longer install targets, or after a full uninstall. A rule it stops shipping stays in ~/.claude/rules with the marker and a janitor stamp; the plugin's installer has to replace it explicitly.
3. **Marker and guard carry-over.** If a moved copy keeps `ai-maestro-janitor:installed-rule` text, a janitor uninstall (`cleanup_user_orphans_if_uninstalled`) deletes it. If it keeps the INERT guard, it goes inert when the janitor DATA dir is absent. Both must be removed from the plugin's copies.
4. **Janitor tests go red.** `_IND_RULES` (test_rules_installer.py:281) fails once the rules leave; this is the janitor's own change (plan §4 Mechanism, issue on Emasoft/ai-maestro-janitor).
5. **Cross-repo name contract.** ai-maestro `CROSS_REPO_CONTRACT` requires the IND bases to cite the overlays by name; a rewrite that drops those citations needs coordination (ai-maestro#83 per the test comment).
6. **Overlays are seeded by `readdir`.** Moving any `rules/aimaestro/*.md` out needs a matching `EXPECTED_OVERLAY_SET` change, and the seed only reaches harness agents. Moving the overlays to a user-scope plugin would make harness-only text load in every session (spec 3P-BND-02).
7. **Role plugins resolve ai-maestro-plugin's scripts.** `resolve_pillar_scripts.sh` rung 3 globs `*/ai-maestro-plugin/*/scripts/prrd-trdd`, and autonomous-agent 1.7.0 and visual-communicator 1.6.0 use it. Moving or deleting prrd-trdd/ breaks them unless the resolver gets a new rung pointing at the 3-pillars plugin.
8. **Janitor code that cannot move.** trdd_common.py and its 13 importers, the 6 TRDD detectors with their dispatch registrations and userConfig keys (`trdd_drift_interval`, `trdd_reminder_interval`, `trdd_staleness_days`, `trdd_path`), the TRDD-state SessionStart hook, the pre/post-compact handoff, ticket_proposal, and the LOCAL design mirror are wired into janitor heartbeat, compaction and ticketing. Moving them means re-implementing a detector framework in the plugin, or they stay as janitor consumers. The rule text cites `scripts/detectors/trdd-drift.py::review_after_epoch` / `::evaluate_unblock_when`, so a moved rule either keeps a cross-plugin pointer or the logic moves too.
9. **The tool on PATH is ai-maestro's, not the plugin's.** ~/.local/bin trddgrep/prrdgrep/specgrep are stale ai-maestro launchers (6754 B vs 6568 B in scripts/pillar-cli). Rules that point to "the 4 tools" describe whatever is on PATH. The plugin's bin/ is not on PATH (zesty: a SessionStart symlink step, not built).
10. **lib/pillar has already diverged** (9 differ, 3+3 one-sided). Two implementations coexist (plan §5.5).
11. **The spec has a single copy, in ai-maestro** (design/specs/3-pillars-spec.md 4.0.0). The rules cite clause ids from it.
12. **Drift already in sources:** ama-proposal-approvals, amama_proposal_approvals.py and bootstrap_design.py use a `refused/` folder (the rule says refused is a column); universal-kanban cites spec 3.0.0 (spec is 4.0.0); governance-trdd-kanban.md says 18 verbs and describes the removed write gate; the checkout trdd-design-tasks.md carries an unreleased reports/ edit (010be429).
13. **USER ruling 3 ordering** (zesty / plan header): no removal or rewrite of janitor rules, overlays, ama-* skills or governance-trdd-kanban.md until the plugin is published on Emasoft/emasoft-plugins and installed at user scope.

## Open questions

1. What are "the 4 tools"? trddgrep/prrdgrep/specgrep + trddkanban (zesty line 14, USER answer, memgrep stays with the janitor), or + memgrep (install-messaging.sh:841; aimaestro-pillar-cli-usage.md title)? The 2026-11-03 directive does not name them.
2. Do the harness-only overlays (`aimaestro-*`) move into a user-scope plugin? The directive says "no more things left in other plugins", but the overlays live in the ai-maestro *project* (server-seeded, not a plugin), and zesty records "ai-maestro keeps seeding the overlays". Do they stay, or ship in the plugin behind a harness gate?
3. Do the janitor's TRDD detectors and hooks (risk 8) count as "hooks related to the 3-pillars rules" that must move, or do they stay as janitor consumers?
4. Do ai-maestro-plugin's `ama-*` skills move whole, or merge into the planned single plugin skill (zesty Step 5)? The server-bound ones (ama-trdd-server, team-kanban, team-governance) need `aimaestro-*.sh`.
5. Are the role-plugin pillar skills (architect, autonomous, maintainer, visual-communicator) in scope? The directive names only 3 sources.
6. Do the user-authored governance-trdd-kanban.md / -full / trdd-read-whole-card.md move into the plugin? They have no source repo; the plan says the USER applies or authorises.
7. Where does ai-maestro-plugin get enabled? It is not in ~/.claude/settings.json enabledPlugins, and ai-maestro/.claude/settings.json has no enabledPlugins. Who loads ama-* is ? INFERRED (per agent workdir).
