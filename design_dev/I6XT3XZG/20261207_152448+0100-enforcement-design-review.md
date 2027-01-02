7 chapter domain groups: Mods; Plugins; Marketplaces; Hooks, Subagents and Skills; Settings and Configuration; Sessions and Runtime; Troubleshooting. model: as set by the harness (not self-verifiable)

# Review of 20261207_150114+0100-enforcement-design.md (TRDD-I6XT3XZG family)

Reviewer: mods-forge-agent (G86.1 second expert). Disclosure: draft section 4 calls mods-forge-agent "a builder"; most cards of this design are pillar-CLI domain (src/lib), where I am no more an expert than the author. Whether this review satisfies G86.1 for the CLI cards is the main agent call (OD11). Read-only run; only this file written.

## Verdict

Not ready to leave design as drafted. Five blockers, then a recommendation.

- B1. Enforcement point bypassed on this machine. `command -v trddgrep` = ~/.local/bin/trddgrep, an ai-maestro launcher (lines 41-56, 121) that execs `<ai-maestro>/scripts/trddgrep.mjs` from the recorded install root, checkout e09caaf17 (2026-10-24). That copy has no `nptGateRefusal` (tldr search of its lib/: 0 hits). A gate added to this repo store binds only R/bin/trddgrep. The draft "no silent path" (section 11) is refuted for a bare `trddgrep move`. Not in the 2.5 table.
- B2. API field edit can change `column` ungated. trdd-edit-guard.ts:202-245 accepts a `column` write inside the zone, checking only vocabulary, zone and blocked-by; no npt, completion or step gate. editTrdd (store 636) has no caller in src/ or hooks/ (tldr references); its comment (~654-657) names it the host app HTTP field-edit funnel. So section 1 bullet 2 "advanceColumn plus archiveTrdd covers every exit, CLI and HTTP alike" is refuted; the 2.5 API row covers step-field writes only, not a column move. Same family as NEW-C/NEW-C2.
- B3. Activation scope missing. plugin.json: published generic tool ("TRDD, PRRD and spec tooling ... for the 3-pillars task-management design system"). Rule 2.3/2, seeding at move and at new, and STEP-FIELDS-MISSING would impose this project golden rules G85-G88 on every corpus the tool serves. Search of the draft for fleet/opt-in/other project/every corpus: 0 hits. New owner decision OD14 below.
- B4. OD11 blocks every gate card. All Stage-1 cards are pillar-CLI domain; no expert agent type exists for it; under G85.2 none can leave design. Ask OD11 first, before minting cards.
- B5. OD3 is not small. `R/bin/trddgrep --porcelain --column todo --limit 0`: 173 cards in todo, 1 verify_assumptions, 1 plan, 1 dispatch, 3 design (B87C07JF, BKF4CA49, LMWUIMEM; draft 2.7 names only BKF4CA49), 1 design_ai_review, 1 design_human_review. Applying plan steps to 173 todo cards is about 520 spawns plus an expert per domain that mostly does not exist.

Recommendation: staged. Stage 1 = CLI gate with an evidence-taking step verb the main agent runs (no mod, no live probe). Stage 2 = observer mod, planned now (owner order on I6XT3XZG: "plan mods to enforce those"), shipped after Stage 1 has run and P1/P5/P7 are probed; prefer OD5 answered as "G75 names pillar-steps" so stamping moves to agent.report and the Bash parse (P5) drops out.

## 1. VERIFIED claims of sections 1-3

| Claim (draft) | Verdict | What I read |
| --- | --- | --- |
| advanceColumn 1282-1506 gates | confirmed, two notes | 1282 export; 1311 findTrdd under lock; 1337 leave-blocked; 1365 VALID_COLUMNS; 1369 zone; 1383-1384 completion; 1388-1389 npt; 1397 enter-blocked, block runs to ~1439 (not 1425). Unlisted gate: ~1324 only tasks/ (or proposals re-propose). No gate names design or plan. |
| trddgrep.mjs 2117-2229 move routes | confirmed | archived->archiveTrdd 2200; refused->refuseTrdd; proposal->advanceColumn 2217; proposals zone->promoteTrdd 2227 (planned only); else advanceColumn 2229. Also `archive` verb ->archiveTrdd 2360 (covered by the store). |
| ...so the gate "covers every exit, CLI and HTTP alike" | refuted | B1 (PATH copy) and B2 (editTrdd column write). |
| setTrddField 1641 refuses column, runs introducedViolations; "set can write any other field and any value" | partly refuted | 1641 def; ~1657 column refusal (columnSetRefusal); 1692 introducedViolations, which calls protectedFieldViolations (trdd-candidate.ts:428), so set already refuses the 2 write-once and 7 record-only fields. Helps NEW-B: extend protectedFieldViolations, set and edit pick it up. |
| trdd-candidate.ts 218-277 | confirmed | comment 218-224 verbatim ("not a security boundary against a writer that edits the file directly"); WRITE_ONCE 225; RECORD_ONLY; recordOnlyRefusal 242; protectedFieldViolations 257-277. |
| edit-guard.ts 449-512 perDocumentCheck, 0/2+ header bypass; last duplicate kept | confirmed | 449 def; column rule only when columnLinesIn(prev) === 1; candidateFrontmatter 283-306 `fm[m[1]] = ...` overwrites, last wins. |
| trdd-vocabulary.ts 233-237 defaultColumnForMissing | confirmed | returns design_ai_review when approved and design-included are true. fixCorpus caller: LEAD, not re-read. |
| trdd-edit-guard.ts 143-200, editTrdd 623-672 | confirmed | 143 def, record-only rule 166; editTrdd def 636. Gap: B2. |
| design-guard logic.ts 654-680 PILLAR_VERBS | confirmed | 656-660; pillarWrite returns undefined (a read) for a verb outside the set. NEW-G2 sound. |
| register.ts 166-175 module-memory sets | confirmed | 168 exempt, 173 running; comment 166-167: after a reload an earlier agent is refused (safe side). |
| types 588-800, 453-490, 12632-12700 | confirmed | line 1 "Written by Claude Code 2.1.337" = `claude --version`. Two facts the draft misses: (i) types 806-808: a deny returned after next(e) fails the hook, so every D3 refusal must be decided before next; (ii) types 10558: `process.run` is itself an event other plugins may hook. |
| index-db.ts 134-155 records table; priority v3 | confirmed | ~147-155; ALTER TABLE records ADD COLUMN priority 216. |
| universal-kanban-3p300-columns.md 6-16 | confirmed | design and design_ai_review by the main agent; plan passes only with a plan FILE. |
| G66.4, G75.1 | confirmed verbatim | prrdgrep show 66, 75. |
| kanban-assign logic.ts 41, 46 (LEAD) | now confirmed | design: main(high) 41; plan: main(high) 46. |
| section 2 anchors | confirmed, one offset | NPT_GATED_COLUMNS 91 (completed, cancelled out); recordOnlyRefusal 237-244; introducedViolations 419-430; 1G8FBSKZ comment 1390-1395; decision-never-judged comment is ~1411-1415, not 1405-1410. |
| 3.2/3.3 house-convention facts | confirmed, one understatement | $.store 4 MiB (house-conventions.md:33); Bash tool.call worktree issue (engine-traps.md:110, #92533) says a hook on Bash tool.call breaks worktree subagents, not only its deny (design-guard already carries this exposure). Missed: engine-traps.md:65, one store file serves every session and read-then-write is not atomic: D4 must key one entry per agentId (one writer per key), not per card. |
| 8JXC8AJL measured $.process.run of bin/trddgrep (LEAD) | not checked | |

Spec gaps found while checking: lifecycle position of bracket origins `planned` and `proposal` is undefined (not in DEFAULT_STATUSES); define them as before backburner for rule 2.3/2. Section 3.6 overclaims "any agent calling step while the mod is on": O3(a) parses direct forms; a script file or interpreter subprocess running bin/lib/trddgrep.mjs passes (design-guard fails closed on unreadable forms only for subagents).

## 2. Cheap design vs pillar-steps vs staged

| | Cheap (set + gate + lint + harness review) | Full (draft, pillar-steps) | Staged (recommended) |
| --- | --- | --- | --- |
| Catches | honest omission: a card cannot pass design/plan without someone writing done | omission; out-of-order spawns; generic worker as author/reviewer; reviewer = author; research not on Haiku (by resolved id) | Stage 1: omission; done only with a named artifact under design_dev/<ID8>/ and an Approval-log line; Stage 2 adds the full column |
| Cheapest fake by the main agent, no rule broken | `set <id> <field> done`, one command, no artifact | mod on: one Haiku spawn with header and throwaway prompt + expert spawns with headers + touched files under design_dev/<ID8>/ (D5 checks existence only); or mod off + `step --evidence`; or Write the card file | Stage 1: write a file under design_dev/<ID8>/ after entering the column, then `step --evidence` it |
| Build | ~6 cards (T4YFBOCN, NEW-A, NEW-C, NEW-D, NEW-E, NEW-H) | 21 rows: CLI verb, 9 write-path changes, mod with 3 hooks + ledger, map, lint, probes | Stage 1 ~9 cards (cheap + NEW-B, NEW-F, NEW-G, NEW-G2) + B1/B2 fixes; Stage 2 = NEW-P0, Y8BCGQ9K, NEW-I, NEW-J/K, HHU5M5AF |
| Failure modes | rubber stamp: the refusal text teaches `set done` | attribution leaks (draft 11); cross-session $.store races; another mod rewriting the prompt before the first-line header is read; deny after next fails the hook; Bash-parse misses (P5); kanban-assign rewriting PILLAR-STEP spawns | Stage 1: touch-file evidence; Stage 2: as Full, minus P5 if OD5 -> G75 |
| Depends on live probes | none | P1, P2, P5, P7 | Stage 1 none |

Why staged: T4YFBOCN verbatim asks for the four fields and for trddgrep to refuse promotion: that is Stage 1. The mod marginal guarantee over Stage 1 is small (it proves spawns happened, not that they informed the design; the fake rises from a touched file to a throwaway spawn plus a touched file) while its risk is the largest of the plan (seven unprobed signals; a leak trains by-hand stamping). The owner also ordered mods, so Stage 2 stays planned; staging is about shipping order. Stage 1 must not wait for Stage 2: NEW-A ships with NEW-F, not with NEW-J (draft 8 last line says "should ship with NEW-J").

Stage 1 shape, cheaply strengthened: the step verb takes `--evidence <path>` and checks it itself: file exists, non-empty, under design_dev/<ID8>/ for author and review (reports/ or design_dev for research), modified after the card last entered the phase column (Approval-log "column -> design" line). The main agent runs it, so OD5 does not arise in Stage 1. Same predicate added to editTrdd column writes (B2). Activation only where the corpus opts in (B3/OD14). Fix the PATH copy (B1/OD15).

## 3. Probes P1-P7

| Probe | Stage 1 | Stage 2 | Settled by reading now? |
| --- | --- | --- | --- |
| P1 agent.report for background spawn, and across a reload | no | yes | half: types event map (~6111-6136) "fires before an agent report reaches its parent, for each run that ends or is stopped"; background failed/stopped runs have "no review", so background is covered; not raised for a workflow agent(), a teammate, a remote agent, an observer, a run with hooks off. Reload case stays live. |
| P2 e.model overrides a pinned agent type | no | yes | mostly: AgentSpawnInput.model doc: undefined lets the agent own model then the parent decide; a hook sets it; only a session-forced model outranks a hook. Counter-evidence: the sonnet-worker agent description records a 2026-11-04 Agent-tool model override that did not take effect on a pinned type. Keep live; do not rewrite model, count only when AgentSpawnResult.model (core: resolved id) contains haiku. |
| P3 what the model reads on deny | no | no | settled: types 801-809, the deny text is the Agent tool error. |
| P4 step via $.process.run not refused by design-guard | no | yes | mostly: register.ts registers only turn.start, turn.complete, agent.spawn, tool.call, so design-guard cannot see process.run. Live: child sandbox/permission; another plugin hooking the `process.run` event (types 10558). |
| P5 Bash parse of move/step forms | no | yes, only if stamping at move | no; parser is offline-unit-testable (pillarWrite, operands). Drops out if OD5 -> G75 (stamp at agent.report). Main-loop Bash calls carry no agentId (register.ts comment), so the matcher must omit agentId. |
| P6 agent.offer lists installed types | no | no | settled, not needed: agent.offer fires per type when offered to the model (types ~405-411), no list; a plugin own $.agent.spawn is no offer; agent.spawn subagentType is already resolved; no listing API found in the types. |
| P7 resolved model = model that answered | no | yes | no: AgentSpawnResult.model is the resolved id at start only. |
| P8 (new) another hook rewrites the spawn prompt before the header is read (kanban-assign NEW-K, prompt appenders) | no | yes | no: hook order inside hooks/index.ts decides; probe with both mods on. |

Load-bearing: none for Stage 1; P1 (reload), P5 (unless OD5 -> G75), P7, P8 for Stage 2.

## 4. Owner decisions

| OD | Recommend | Reason | Whose |
| --- | --- | --- | --- |
| OD1 | A, third field per phase | G86 is its own golden rule; "waiting for review" stays queryable | owner: extends the owner-spelled four-field schema |
| OD2 | yes, by-hand stamp with mandatory reason and evidence path, lint warn | without it any corpus without mods (print, CI, other projects, the PATH copy) deadlocks at design; in Stage 1 it is the mechanism | owner: the escape hatch of a golden rule |
| OD3 | apply plan steps to cards not yet planned, but owner must see the number: 173 todo | G88 binds planning done from now; cost about 520 spawns and experts that do not exist; 3P-KAN-21 is a grandfathering precedent if the owner prefers | owner, because of the scale |
| OD4 | allow same type, different instance, never a resume of the author | some domains have one expert type; "another expert agent" reads as another agent | owner: reading of G86.1 text |
| OD5 | ask the owner to name pillar-steps in G75 | removes the G66.4 interpretation and the Bash parse (P5); stamp at agent.report | owner only (golden) |
| OD6 | lint first (STEP-NOT-ADOPTED warn), gate later | measure before refusing | main agent (technical) |
| OD7 | audit only | the only task-type whose lifecycle has no design/plan | main agent (technical) |
| OD8 | reset assignment and review on re-entry, keep research | a returned design needs a new author and review | main agent (technical) |
| OD9 | 1 | the rule says "Haiku subagents"; count is not the evidence | main agent (technical) |
| OD10 | yes, in Stage 2, small tool.call guard on Write/Edit of design/**/TRDD-*.md for every agent | direct file write is the one forgery path every design leaves; governance already forbids it | owner: binds the main agent |
| OD11 | ask FIRST: name or create a pillar-CLI expert, or a dated one-family exception | blocks every Stage-1 card (B4) | owner |
| OD12 | design/requirements/expert-agents.json | tracked, project-scoped, design-guard covers it | main agent (technical) |
| OD13 | blocked-by, with fewer cards (staged) | G82.1 + G83.1 are met literally by blocked-by; npt is impossible for shared prerequisites (claim map trdd-graph.ts:556-567, twoParents 583-588) | main agent, owner veto. Cost understated in the draft: a card cannot leave blocked until its blockers ship (store 1337-1352), so blocked-by serializes design and plan too, not only dev; npt gates only from dispatch |
| OD14 (new) | gate, seeding and STEP-FIELDS-MISSING only in a corpus that opts in (a corpus setting, or its PRRD carrying G85-G88) | published generic tool; B3 | owner |
| OD15 (new) | the main agent runs R/bin/trddgrep, or ~/.local/bin/trddgrep is repointed (local), and an issue is filed on the ai-maestro side for its copy | B1 | main agent (local), owner for ai-maestro |

## 5. Strongest reason not to build Stage 1, and its likeliest failure

Strongest reason against: the gate turns backlog into blocked backlog. Under G85.2 its own cards cannot leave design (no pillar-CLI expert, B4), and once shipped it converts 173 todo cards into plan-step debt whose expert authors mostly do not exist; meanwhile it binds only R/bin/trddgrep (B1). The owner asked for it verbatim, which is why the recommendation keeps it, but OD11, OD3, OD14 and B1 must be settled before NEW-A ships.

Most likely failure: rubber stamp. Facing many gated cards and no expert for most domains, the main agent writes evidence files that only exist to pass the check and runs `step` (or `--by-hand`); the gate then certifies nothing while costing a command per field. Signals: STEP-BY-HAND count; evidence files that are tiny or modified seconds before the step. Prevention: answer OD3 and OD11 before release; evidence checks (non-empty, mtime after entering the column); refusal text that names the spawn to make, never the command that silences the gate.

## Checks

- check-mod.sh: not run; no mod built or changed (review only).
- No live probe run. No code, card or git write.
- Recommended tool skills: none missing (tldr, fastedit used as CLIs).

## Tool-contract breaches of this run

1. `tldr body ... 2>&1 | tldr body /dev/stdin --from 1 --to 2 -f text >/dev/null` on the draft (a malformed `-to` read), output discarded; the read was redone with a ranged tldr body.
2. Same discarded pipe pattern once on plugin.json; then plugin.json lines 1-12 only were read (ranged read of the head, used for name and description).
3. Corpus-wide `tldr references advanceColumn/editTrdd R` listed 20 of 31 hits (the tool own display cap); not relied on; redone scoped to src/ and hooks/.
4. A board listing over 35 KB was cut to a preview by the harness; I did not read it; counts were taken with `grep -ac` on per-column files.
5. Single-line `tldr body --from N --to N` loops to pin line numbers (ranged reads, selective by design).
6. `file` on the launcher (type only) and `git -C <ai-maestro> log -1` (one commit line).
No Read, Edit or Write tool; no cat, head, tail, sed, awk or grep on content; no git add or commit.
