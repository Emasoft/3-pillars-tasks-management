# 3-pillars migration plan — move every 3-pillars asset into this plugin (TRDD-53GAE0MO)

Status: PROPOSAL for USER review, 2026-11-04. Nothing in sections 4-6 is built or sent beyond what section 2 lists as done. The USER directives are quoted verbatim on TRDD-53GAE0MO; the asset inventory is reports_dev/smart-worker/20261104_000131+0100-3pillars-asset-inventory.md (gitignored; its facts are summarized here).

## 1. Goal

This plugin (3-pillars-tasks-management) becomes the only home of the 3-pillars system: the rules and their references, the skills, the hooks and detectors, the tools, and the spec. It is installed at user scope, so every session gets the rules, the skills and the tools on PATH (harness agents: only once P0b shows how they receive user-scope assets; tools on PATH: only after the ai-maestro hand-over P3). Nothing 3-pillars stays in ai-maestro-janitor, ai-maestro-plugin or the ai-maestro project. Binding order (USER ruling 3, 2026-10-21): nothing is removed or rewritten elsewhere until this plugin is published on Emasoft/emasoft-plugins and installed at user scope.

## 2. Done so far

- Built in this repo only, not yet reachable by agents (the prrdgrep they run is the ai-maestro copy, which has neither): prrdgrep add (create a rule) and edit (change one) are separate (1fa9a2a); prrdgrep init --scope project|local|user creates the design tree and an empty PRRD (07a2d6f, 2a803bc, 60f5500); the move gate (9ad0aa8).
- Janitor coordination with the janitor session, provisional: its card TRDD-8FYNVBWL (janitor repo). Its release N will not be built before the USER approves this plan.
- The PRRD bootstrap text and governance-trdd-kanban.md edits exist on the unpushed janitor branch fix/prrd-bootstrap-init (698782e4, 127926b5, a17f2148, 23c434db, 15a3f0f5); they are ported into this plugin rules/ in phase P1, and the branch is never merged. The edited governance-trdd-kanban.md is already the installed copy (2026-11-03 23:38, original kept as ~/.claude/rules/governance-trdd-kanban.md.bak-20261103_233825+0100), so the P1 takeover must not back it up a second time.

## 3. What moves (from the inventory)

| Source | Assets | Notes |
|---|---|---|
| ai-maestro-janitor | rules prrd-design-rules.md, trdd-design-tasks.md, universal-kanban.md; references prrd-design-rules-full.md, trdd-design-tasks-full.md, universal-kanban-3p300-columns.md; detectors trdd-drift, trdd-reminder, trdd-state-reconciliation, trdd-cross-card-blindspot, report-to-trdd-drift (and design-tracked); hook on-session-start-trdd-state.py; the TRDD part of the pre/post-compact handoff | trdd_common.py has 13 janitor importers; after the move they call trddgrep --porcelain (USER ruling relayed 2026-11-04). The detectors are Python; this plugin is Node. |
| ai-maestro-plugin | scripts/prrd-trdd (prrd_lib, get-prrd, findprrd, prrd-edit, findtrdd, kanban, amama_proposal_approvals, bootstrap_design, resolve_pillar_scripts.sh); skills ama-trdd-find/-update/-write/-transition/-server, ama-prrd-get/-find/-edit/-propose, ama-kanban-render, ama-proposal-approvals, team-kanban, team-governance (pillar parts) | Mostly superseded by trddgrep/prrdgrep; two role plugins find prrd-trdd by a cache glob, so the resolver needs a rung pointing here before removal. Some skills use a refused/ folder the rule no longer has. |
| ai-maestro project | overlays rules/aimaestro/aimaestro-trdd-approval, -kanban-multiagent, -prrd-governance, -manager-approval-defaults, -pillar-cli-usage; seed lib/agent-rules-seed.ts; lib/pillar (diverged: 9 files differ); scripts/*grep.mjs and the ~/.local/bin launchers; design/specs/3-pillars-spec.md 4.0.0 (the only copy) | Server-seeded per agent folder, 0444, restored to shipped bytes; owned by the supervising ai-maestro session. |
| ~/.claude (user-authored) | rules governance-trdd-kanban.md, trdd-read-whole-card.md; rules-reference governance-trdd-kanban-full.md | No source repo; this plugin takes them over once, after a .bak copy. |
| Role plugins (later phase) | architect, autonomous, maintainer, visual-communicator pillar skills | Not among the three named sources; in scope after publish (default, USER may veto). |

## 4. Contracts

- Marker: the first line of every rule and reference this plugin installs is <!-- 3-pillars-tasks-management:installed-rule version=X -->, X = the plugin semver. No shipped file contains ai-maestro-janitor:installed-rule or the janitor rule-stamp (a test enforces it).
- Install (SessionStart hook of this plugin): rules to ~/.claude/rules/, references to ~/.claude/rules-reference/ under their current names. A file is written when it is absent, or carries this marker with an older version, or carries the janitor stamp or marker and not this one (one-time takeover); governance-trdd-kanban.md, trdd-read-whole-card.md and governance-trdd-kanban-full.md are taken over once after a .bak copy, unless a .bak of that file already exists (governance-trdd-kanban.md has one since 2026-11-03); any other file without this marker is never touched.
- Uninstall: a command this plugin ships removes only files carrying its marker (no hook runs after an uninstall).
- Tools on PATH (PROVISIONAL, blocked on the ai-maestro hand-over): a stable shim in this plugin DATA dir resolves the newest installed version at run time; ~/.local/bin/{trddgrep,prrdgrep,specgrep} (and the 4th tool) link to that shim, after a backup of the existing ai-maestro launchers and the USER word. trddgrep --version prints "3-pillars-tasks-management <version>"; consumers treat any other output as a failure.
- trddgrep --porcelain stays TAB-separated path, id, column, zone, title, pinned by a test (the janitor depends on it).
- Rule text: the IND rules drop the janitor INERT guard and apply in every session; overlays carry a header that makes them apply only in a registered ai-maestro agent folder (the exact test is decision D3).

## 5. Phases

- P0. USER decisions (section 6).
- P0b. Verify how harness agents load rules and plugins. The janitor skips its user-scope rule installer for them (thin_harness, on-session-start.py:957, 1240, 1283, 1301) and ai-maestro-plugin is loaded per agent folder. If harness agents do not load user-scope ~/.claude/rules or user-scope plugins, P5 must not remove the overlays, the seed or the ama-* skills until they receive this plugin copies another way.
- P1. Build in this repo, nothing removed elsewhere: rules/ and rules/references/ (ported text, marker, fixed FULL REFERENCE paths); the installer and the uninstall command; the PATH shim and --version (installation of the links waits for P3); the porcelain pin test; the STATE-block hook; the detectors; one skill set replacing the ama-* pillar skills; the spec copy; fixes queued on the cards (append --create before Approval log, the init home coupling, the worktree project-id). Each increment: worker, build, full suite, type-check, commit by path, one review.
  Waiting on decisions: the detectors (D2), the overlay gating and the harness-only skills (D3). Also in P1: a field-complete machine output, trddgrep show --json (frontmatter, STATE block, blocked-by, npt, eht, implementation-commits), for the janitor importers that --porcelain (path, id, column, zone, title) cannot serve.
- P2. Janitor release N (janitor session, after the USER approves): never overwrite or remove a file with this marker; and, only if D2 = move, its TRDD detectors and STATE hook stand down while 3-pillars-tasks-management@emasoft-plugins is enabled (if D2 = stay, they keep running).
- P3. ai-maestro hand-over (supervising ai-maestro session, to be contacted with the USER word): stop writing the ~/.local/bin launchers or defer to this plugin; converge or retire its lib/pillar copy (the two share the per-scope SQLite index); stop seeding the overlays this plugin now ships; the spec home moves here. P3 is a precondition of saying the tools are available to agents (P4) and of janitor N+1.
- P4. Publish this plugin on Emasoft/emasoft-plugins and install it at user scope (USER-triggered), after P2 is installed.
- P5. Removals, each by its owner, only after P3 (tools on PATH) and P0b: janitor release N+1 (drops its rules, references, detectors and STATE hook if D2 = move, tests; dispatch.py, the gate test and the other trdd_common importers call trddgrep (show --json where --porcelain is too thin); ticket_proposal.py, ticket-dispatch and issue_catalog write proposal cards through trddgrep new; the LOCAL design mirror in memory_scopes.py is settled with card J TRDD-UFQUF21L; janitor-footprint.md, the _IND_RULES test, the trdd_* userConfig keys and dirty-tree.py _PROPOSAL_PREFIX are updated; janitor CI installs the CLI); ai-maestro-plugin drops prrd-trdd and the ama-* pillar skills after its resolver points here; ai-maestro drops the overlays, the seed entries, its git-tracked .claude/rules copies and updates CROSS_REPO_CONTRACT and EXPECTED_OVERLAY_SET in tests/unit/aimaestro-overlay-filename-contract.test.ts; the role plugins (later).

## 6. Decisions for the USER

- D1. The 4th tool. Conflict: an earlier recorded USER answer says trddkanban (to build) with memgrep staying in the janitor; the 2026-11-04 relayed ruling says "all the other tools must migrate", and ai-maestro calls memgrep the 4th pillar tool. Open.
- D2. Detectors: port to Node and run from this plugin hooks (default taken), or keep them in the janitor as consumers of trddgrep.
- D3. Overlays: ship here gated (default taken) or leave them with ai-maestro; and what marks a registered ai-maestro agent folder.
- D4. Role plugins in scope in a later phase (default taken).
- D5. PATH: replacing the ai-maestro launchers in ~/.local/bin (backup first) once P3 is agreed.
- D6. Permission to message the supervising ai-maestro session and the ai-maestro-plugin owner for P3 and P5.

## 7. Risks

- Two installers overwriting each other: closed by the marker contract and by publishing only after janitor release N is installed (a janitor session rolls to N on its next heartbeat).
- ai-maestro sessions switching to a diverged lib/pillar when PATH changes, and the shared SQLite index: blocks D5 until P3.
- A void of instructions: closed by ruling 3 ordering (P4 before P5), and for harness agents only once P0b shows how they receive this plugin assets.
- --porcelain is too thin for the janitor importers (they need STATE blocks, blocked-by, npt, eht, implementation-commits): closed by the field-complete trddgrep show --json contract in P1 before janitor N+1.
- Role plugins broken by moving prrd-trdd: closed by the resolver rung before removal.
- Drift already present (refused/ folder, spec 3.0.0 citations, the 18-verb text): fixed in the ported text in P1.
