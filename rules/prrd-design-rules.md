# PRRD: Project Requirements & Rules Document

> **Left-over check.** If the directory `{{3P_DATA_DIR}}` does not exist, this file may be left over from an uninstalled 3-pillars-tasks-management plugin (Claude Code does not clean `~/.claude/rules/` on uninstall), and its reference pointers and tools may be gone. Tell the user, who may delete THIS rule file only, never a `design/` corpus or any memory store. The rule stays in force.
>
> **Layering note.** This is the UNIVERSAL BASE (IND) of the PRRD
> pillar. In a standalone project golden rules come from the USER and the
> project's own Claude adds and revises silver rules. When the project is a
> registered ai-maestro agent workdir, the server-installed overlay
> `aimaestro-prrd-governance.md` EXPANDS this base with the per-title
> authority matrix, `$AID_AUTH` enforcement, and COS-routed proposal
> queues — it never restates this base.

**Rule:** a project has at most ONE authoritative rules document — the **PRRD** — at
`<project-root>/design/requirements/PRRD.md` (`{{3P_BIN_DIR}}/prrdgrep init` creates it when missing),
git-tracked, never gitignored. Every agent that authors a TRDD, writes code, produces an
artifact, or proposes a design decision in that project MUST read the PRRD (if any) first and
adhere to it. The PRRD is the project's constitution; it overrides any general convention an
agent would otherwise apply. When a PRRD exists, there is no substitute for it.

> **FULL REFERENCE (read on demand — do NOT paste it here):**
> `{{3P_DATA_DIR}}/rules-reference/prrd-design-rules-full.md`
> It holds the file anatomy, the proposal-queue schema, the `{{3P_BIN_DIR}}/prrdgrep` command surface
> (read, search, add, change), the mirror (§0) discipline, the
> bootstrap + migration procedures, the grep cheat-sheet, and the anti-patterns.
> Everything below is normative on its own.
> Which tool and verb answers a question: the skill `3-pillars-tasks-management:trdd-prrd-spec-commands`.

## No PRRD.md, or no design folder at all

Run `{{3P_BIN_DIR}}/prrdgrep init --scope project` (or `--scope local` / `--scope user`) if `{{3P_BIN_DIR}}/prrdgrep help`
lists it: it creates that scope's design folders and an empty PRRD.md. If not, say so once and
proceed — per USER directive 2026-11-03, an exception to "file the missing verb and stop". No
PRRD, or an empty one, means no project rules: proceed unconstrained, never waiting for the
USER's requirements.
Golden rules come later, and only from the USER: typed by the USER, added by an agent the USER asked (`{{3P_BIN_DIR}}/prrdgrep add golden "<text>" --user`), or, in a project where the requirements-drafts mod converts drafts, written by the mod from a saved draft of the USER, through a subagent and a classifier model. Silver rules come from the project's own Claude outside the harness (`{{3P_BIN_DIR}}/prrdgrep add silver "<text>"`), the MANAGER inside it. Apart from such mod or harness automation, no subagent writes the PRRD: like every file under `design/`, it is the main agent's to write (`trdd-design-tasks.md` step 17).

## The two tiers

- **🥇 GOLDEN — what the USER requires.** The provenance of a golden rule is the USER. It reaches the PRRD by these paths: the USER adds it; the USER asks the main agent to add it (`--user`); or, in a project where the requirements-drafts mod converts drafts, the mod writes it from a saved draft of the USER, through a subagent and a classifier model. No agent adds, edits, deletes, promotes or demotes a golden rule on its own, not even the MANAGER; an agent that thinks one is wrong asks the USER.
- **🥈 SILVER — what the golden rules imply, added by the agent.** A silver rule does not come from the USER. It states what a golden rule needs but does not say: a prerequisite the golden rule needs to work, or a safeguard that keeps the project in a valid state once the golden rule is implemented. Silver rules are the supporting bridges and safety nets that make a golden rule feasible without breaking the rest of the project. Without a harness the project's own Claude adds, revises and deletes them without asking; in the harness the MANAGER does, every other agent proposes, and team-internal agents route the proposal through their CHIEF-OF-STAFF.

**Silver rules are to golden rules what derived TRDDs are to TRDDs.** A TRDD states a task, and its derived TRDDs carry what that task needs: the prerequisites to finish first (`npt:`) and the effects to handle after (`eht:`). A golden rule states what the USER requires, and its silver rules carry what that requirement needs: the rules that must hold for it to work, and the safeguards against the issues it brings. When a golden rule is added, look for the holes it opens (a conflict with another rule, a state of the project it makes invalid, a missing prerequisite, an effect on code or data) and add a silver rule for each. A silver rule cites the golden rule it supports (`PRRD G<n>`). A conflict between two golden rules is not closed by a silver rule: ask the USER.

Both live as one flat bullet list per section in `PRRD.md`. No sub-sections, nested headings,
or tables of rules.

## Rule identity — `<letter><number>.<version>`

```
- **G7.4** — <rule text, one rule per bullet>
- **S64.134** — <rule text>
```

| Piece | Meaning | Mutable? |
|---|---|---|
| **letter** `G`/`S` | current authority — golden or silver | YES — flips on promote/demote |
| **number** | globally unique id, **never reused** (even after deletion) | NO |
| **version** | edit counter, bumped on every text change | forward only |

**Numbers are unique across BOTH tiers** — `G7` and `S7` cannot coexist. Promote/demote
flips ONLY the letter; the number and version are unchanged (`S70.3` → `G70.3`). Editing
the text bumps only the version (`S70.3` → `S70.4`).

**This is the load-bearing invariant:** a citation by number always points at the same rule
regardless of the letter in front of it. Tools MUST accept the number alone and ignore any
G/S the caller supplied — the letter is for human readers, the number is for machines.

The frontmatter line `highest-rule-number: <n>` keeps the highest number ever declared. `{{3P_BIN_DIR}}/prrdgrep add` numbers past it and raises it in the same write, `{{3P_BIN_DIR}}/prrdgrep edit` raises it in the same write when it removes a rule, the guard refuses lowering or dropping it, and `{{3P_BIN_DIR}}/prrdgrep init --upgrade` adds it to an older PRRD. Only `add`, `edit` and `init --upgrade` keep it current: a rule written by hand in an editor does not raise it.

## The metadata block: `{key:value, ...}` at the end of a rule

```
- **G34.1** — all the toolbar buttons must be green {implemented:false, created:2026-11-18T00:24:05+0100, updated:2026-11-18T00:24:05+0100}
```

A rule line may end with ONE block of `key:value` entries that track the life of the rule. The block is
not rule text: changing it does not bump the version, and a citation never includes it.

- Keys are open (`[a-z][a-z0-9-]*`); a value holds no space, comma or brace. Known keys:
  `converted-to-trdd`, `need-specs`, `specs-written`, `implemented` (`true` or `false`); `created`,
  `updated` (ISO 8601 with the local offset).
- Never write a block by hand. `{{3P_BIN_DIR}}/prrdgrep set <id> <key> <value>` sets one entry and moves `updated`;
  `{{3P_BIN_DIR}}/prrdgrep add <tier> "<text>" --meta <key:value>` writes entries with a new rule, which is always
  stamped with `created` and `updated`; `{{3P_BIN_DIR}}/prrdgrep list --json` and `{{3P_BIN_DIR}}/prrdgrep show <id> --json` give the
  rules as data (`text` without the block, `meta` with its entries, `lines` for how many lines a rule spans).
- Stamps: `add` writes `created` equal to `updated`. `set` and `edit` refuse to change or remove `created` once written
  (write-once) and refuse to remove `updated`; `set` moves `updated` on every block change, `edit` stamps it when it raises the
  version; `lint` reads one file and no history: it checks that both are real ISO dates, that `updated` is not earlier than
  `created`, and that `created` is not later than now. While a `created` lies in the future, the stamp that `set` and `edit` put into
  `updated` is that `created`, not the time of the write. Lint also reports a `highest-rule-number` below the highest declared rule: raise it with `init --upgrade`. These last two
  findings refuse no write. A block with `updated` and no `created` passes lint: `set` writes exactly that on a rule that had no block (decided on TRDD-3TNC3ENS).
- The block of a golden rule is part of the golden rule: any change of it needs `--user`.
- Full grammar, edge cases and refusals: the reference.

## Citation grammar

`PRRD G64.134` — space mandatory (for grep), letter written for the
human reader, version pinned. `PRRD G64` (no version) means "whatever rule 64 says now" —
a floating claim. Use the pinned form for a claim about the rule as it exists today.

## Authority

| Actor | GOLDEN | SILVER |
|---|---|---|
| **USER** | edit/add/delete/promote/demote | yes |
| **an agent the USER asked** | the change the USER asked for, with `--user` | as its own role allows |
| **MANAGER** | **NO** change on its own — may only forward the user's intent | add/revise/delete without user approval |
| other agents, in the harness | no change on its own | no — **propose** |
| own Claude, no harness | no change on its own | add/revise/delete |

`prrdgrep` (this plugin's PRRD write path) enforces the golden half: `add golden`, and every edit,
promote or demote that touches a golden rule, is refused without `--user` (a golden rule comes from
the USER). The MANAGER/COS half is enforced in the harness, by the harness's own PRRD editing
tool (not shipped by this plugin), which refuses a non-MANAGER silver edit (`403 — propose via COS`) and
a MANAGER golden edit (`403 —
golden rules are user-only`). Whether that tool accepts a golden change the USER asked an agent to
make is the harness's own rule, not set by this plugin. Outside the harness the project's own Claude
edits silver rules without `--user`; a golden change always needs `--user`, which states that the
USER made the change or asked for it. Passing `--user` for a change the USER never asked for forges
that provenance.

## Cross-reference with TRDDs

Every TRDD constrained by PRRD rules MUST cite them:
- **frontmatter** — `relevant-rules: [3, 27, 64.134]` (bare numbers; pinned versions ok),
- **body** — inline as `PRRD G64.134`.

A TRDD with no `relevant-rules:` claims to be unconstrained by any project rule. That is
possible but uncommon — verify it is genuine (with no PRRD, `[]` needs no check).

## Recommended baseline golden rule G1.1 — GitHub authorship self-identification

Every AI Maestro project's PRRD SHOULD carry this as its first golden rule: every agent
that writes to GitHub MUST begin the body with a one-line self-identification of which
agent/role/plugin authored it (all agents share one human-owner GitHub identity), and the
line carries NO `@` — a pasted template with a bare handle PAGES a real account. GOLDEN
because it is an anti-impersonation convention the MANAGER must not weaken. Recommended
line text + the janitor#198 incident: the FULL REFERENCE above.

## Does NOT apply to

Plugin-level conventions (they live in the plugin's own docs), the general-purpose rules in
`~/.claude/rules/`, one-off decisions captured in a TRDD
(they constrain only that TRDD's scope), or security frameworks the project merely consumes
(reference them **inside** a PRRD rule; don't paste the framework in).
