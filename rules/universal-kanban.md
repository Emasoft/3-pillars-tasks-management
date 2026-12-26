# Universal kanban — the permanent task system of every project

> **Left-over check.** If the directory `{{3P_DATA_DIR}}` does not exist, this file may be left over from an uninstalled 3-pillars-tasks-management plugin (Claude Code does not clean `~/.claude/rules/` on uninstall), and its reference pointers and tools may be gone. Tell the user, who may delete THIS rule file only, never a `design/` corpus or any memory store. The rule stays in force.
>
> **Layering note.** This is the UNIVERSAL BASE (IND) of the kanban
> pillar — a MONO-agent task manager that assumes nothing beyond a git
> repo and one Claude. When the project is a registered ai-maestro
> agent workdir, the server-installed overlay
> (`aimaestro-kanban-multiagent.md`) EXPANDS this base into a
> multi-agent shared board with dashboard and GitHub-Project sync — it
> never restates this base.

**Rule:** Every project runs ONE kanban board, and that board is not a
separate tool — it is a **VIEW over the TRDD corpus**. What a column shows is
the TRDD file itself, under `design/`: its column is its frontmatter
`column:` field; moving it = editing `column:` (plus the `git mv`
between design/ folders when the move crosses a lifecycle zone, per
the TRDD folder-lifecycle rules). There is no second task database to
drift out of sync — the TRDDs ARE the board.

## The ratified 22-column vocabulary (3-pillars 3.0.0)

The 22-column set was ratified by the USER on 2026-08-23. This rule owns the column vocabulary: the lists below name the 22 columns and the 27 legal values that the tools accept.

**22 columns**, 1:1 with the TRDD `column:` enum — **19 lifecycle**:

```
backburner → approval → design → design_ai_review
  → design_human_review → todo → verify_assumptions → plan
  → dispatch → dev → testing → ai_review → human_review
  → complete → publish → published → deploy → live → live_auditing
```

plus **3 exception** columns: `blocked`, `failed`, `superseded`.
Identifiers are snake_case; hyphenated spellings are prose-only.
The five 3.0.0 additions' normative meanings live in
`{{3P_DATA_DIR}}/rules-reference/universal-kanban-3p300-columns.md` — READ IT before
moving any TRDD into one of them (`design` now precedes `todo`).

**The LEGAL SET for `column:` is 27, not 22**: five
BRACKET values sit outside the board — `proposal`, `planned`,
`refused`, `completed`, `cancelled` — defined by the folder lifecycle
in `trdd-design-tasks.md`. `proposal`/`planned` are the intake
antechamber ahead of `backburner`; terminal values leave the board,
each archived AS ITSELF into `design/archived/`
(except `refused`: a refused TRDD stays in `design/proposals/`, owner ruling 2026-09-24).

**Pre-3.0.0 TRDDs are grandfathered**: entered `todo`,
`design` or `backburner` on or before 2026-08-23 ⇒ conformant under
that column's OLD meaning — never flagged, never auto-migrated.

This vocabulary is CANONICAL: every consumer aligns TO it, never the
reverse; a coarser view may GROUP columns for display but must
round-trip mutations back to the full vocabulary.

## Mono-agent operation (the standalone mode)

In a standalone project there is exactly ONE schedule and ONE worker:

- **Single assignee.** Every task's `assignee:` is the project's own
  Claude. There is no dispatch decision to make — `dispatch → dev` is
  a self-assignment.
- **Self-managed.** The same Claude authors the TRDDs, moves
  them through the columns as it works, and reports the board state to
  the USER. The USER steers by approving proposals and reviewing
  `human_review` TRDDs; the Claude does everything else. That Claude is the
  MAIN agent: a subagent implements, and never writes a TRDD or moves a
  column (`trdd-design-tasks.md` step 17).
- **WIP discipline.** Keep few TRDDs in the WORK columns
  (`dev`/`testing`/`ai_review`) at once; a mono-agent board with ten
  parallel `dev` TRDDs is a sign of context-thrash, not throughput.
- **Exception columns are signals to the USER.** `blocked` TRDDs list
  their `blocked-by:`, the part of `depends-on:` that is not completed yet; `failed` TRDDs stay on the board (retryable —
  never archived automatically or routinely; only an EXPRESS give-up decision by the USER or
  main agent archives one, definitively; `cancelled` is the non-archiving
  way out); `superseded` TRDDs leave the board on the
  next archival pass.

## Rendering the board

The board is greppable — no server required:

```bash
# The whole board in one shot (column per TRDD)
{{3P_BIN_DIR}}/trddgrep --porcelain --limit 0
# Needs attention
{{3P_BIN_DIR}}/trddgrep --porcelain --limit 0 --column blocked
{{3P_BIN_DIR}}/trddgrep --porcelain --limit 0 --column failed
# Every project of this machine, and an export (json, ndjson, xml, html, md, tsv)
{{3P_BIN_DIR}}/kanbangrep --all --column blocked
{{3P_BIN_DIR}}/kanbangrep --format json
```

`kanbangrep` only reads and holds nothing of its own: the TRDD files are the kanban.
Which tool and verb answers a question: the skill `3-pillars-tasks-management:trdd-prrd-spec-commands`.

Render it for the USER as a compact table (column → TRDDs with
`TRDD-<id8>` + title) whenever asked "what's on the board" / "status".

## TRDD discipline

- **One TRDD per piece of work.** No work without a TRDD file behind it; no TRDD that should be
  worked on without appearing on the board.
- **Todo-list entries reference their TRDD** (`TRDD-<id8>` in the
  subject) so the ephemeral session todo list and the durable board
  stay linked.
- **Column moves follow the TRDD rules** — the folder lifecycle and the
  `updated:` bump live in `trdd-design-tasks.md`; the table of legal
  transitions is in `{{3P_DATA_DIR}}/rules-reference/trdd-design-tasks-full.md`.
  This rule adds no second state machine.
- **Every issue is a TRDD.** An issue met while working is minted as a TRDD in the turn it
  is met (`trdd-design-tasks.md` step 16). An issue that is not on the board cannot be
  pulled, so it is not being solved. The one exception is in step 16: where the
  ai-maestro-janitor plugin is installed, an issue about the janitor or about repo
  maintenance may go to a janitor ticket instead.

## Why this exists

One source of truth (a kanban that IS the TRDD corpus cannot drift),
portability (git + markdown + grep is the whole stack), and an upgrade
path (the ai-maestro overlay turns the same board multi-agent without
migrating any data — the board was made of TRDDs all along).
