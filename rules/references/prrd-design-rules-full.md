# PRRD: Project Requirements & Rules Document

> **Layering note.** This is the UNIVERSAL BASE (IND) of the PRRD
> pillar. In a standalone project golden rules come from the USER and the
> project's own Claude adds and revises silver rules. When the project is a
> registered ai-maestro agent workdir, the server-installed overlay
> `aimaestro-prrd-governance.md` EXPANDS this base with the per-title
> authority matrix, `$AID_AUTH` enforcement, and COS-routed proposal
> queues — it never restates this base.

**Rule:** A project has at most ONE authoritative rules document — the
**PRRD** (Project Requirements & Rules Document) — at
`<project-root>/design/requirements/PRRD.md`, created by `{{3P_BIN_DIR}}/prrdgrep init`
when missing. Every agent that authors a TRDD, writes code, produces an
artifact, or proposes a design decision in that project MUST read the PRRD
(if any) first and adhere to its rules. The PRRD is the project's
constitution; it overrides any general convention an agent might otherwise
apply.

When a PRRD exists, there is NO substitute for it. Skills, personas, plugin
rules, and even this file describe **how PRRDs work**; the PRRD itself
describes **what is required of THIS project**.

## Location and shape

**Canonical path:** `<project-root>/design/requirements/PRRD.md`

- `design/requirements/` lives at the project root and is **git-tracked**.
- It MUST NOT be in the project's `.gitignore` — fix the gitignore if it is.
- There is at most **one** PRRD.md per project. No per-team copies, no
  per-feature variants. Sub-project rules belong inside the single PRRD.

If `design/requirements/` (or `design/` itself) does not exist, run
`{{3P_BIN_DIR}}/prrdgrep init --scope project` — see "Bootstrap" below.

## File anatomy

```markdown
---
prrd-version: 1.42                        # bumped on EVERY edit
updated: 2026-06-02T11:53:00+0200         # ISO 8601 + local TZ
project: my-project-name
canonical-source: design/requirements/PRRD.md
mirrors: []                               # paths of any read-only mirrors of this PRRD
---

# Project Requirements & Rules

<one-paragraph project description so the reader knows what the rules apply to>

## §0. Canonical source + copies

<the §0 mirror-index pattern — see "Mirror discipline" below>

## §I. How to read this document

- Rules are numbered globally across G and S sections (see "Rule identity").
- A citation `PRRD G7.3` means "rule 7, version 3, currently golden".
- A citation `PRRD S7.3` means "rule 7, version 3, currently silver".
- `G` and `S` are LIVE annotations — the rule's status at the moment of
  the citation. The same rule may later be promoted/demoted; lookups by
  number are stable across that change.

## 🥇 GOLDEN — set by the USER (immutable to any agent)

The provenance of a golden rule is the USER. It reaches the PRRD by these
paths: the USER adds it; the USER asks the main agent to add it
(`--user`); or, in a project where the requirements-drafts mod converts
drafts, the mod writes it from a saved draft of the USER, through a
subagent and a classifier model. No agent adds, edits, deletes, promotes
or demotes a golden rule on its own. An agent who thinks a golden rule
needs revision files a **proposal** (see "Proposal queue") and waits for
the user to decide.

- **G1.1** — <rule text, single sentence or short paragraph>
- **G3.2** — <rule text>
- **G7.4** — <rule text>
  Multi-line continuation indented under the bullet.

## 🥈 SILVER — revisable without USER approval

A silver rule does not come from the USER. It states what a golden rule
needs but does not say: a prerequisite the golden rule needs to work, or
a safeguard that keeps the project in a valid state once the golden rule
is implemented. Silver rules are the supporting bridges and safety nets
that make a golden rule feasible without breaking the rest of the
project. Without a harness the project's Claude adds, revises and
deletes them without user approval (every revision is committed, so git
is the audit trail). The ai-maestro overlay narrows silver authority to
specific titles and adds proposal routing.

- **S2.4** — <rule text>
- **S4.1** — <rule text>
- **S64.134** — <rule text>
```

**Silver rules are to golden rules what derived TRDDs are to TRDDs.** A TRDD states a task, and its derived TRDDs carry what that task needs: the prerequisites to finish first (`npt:`) and the effects to handle after (`eht:`). A golden rule states what the USER requires, and its silver rules carry what that requirement needs: the rules that must hold for it to work, and the safeguards against the issues it brings. When a golden rule is added, look for the holes it opens (a conflict with another rule, a state of the project it makes invalid, a missing prerequisite, an effect on code or data) and add a silver rule for each. A silver rule cites the golden rule it supports (`PRRD G<n>`). A conflict between two golden rules is not closed by a silver rule: ask the USER.

That is the whole format. No nested headings inside the GOLDEN / SILVER
sections, no sub-sections, no tables of rules. **One flat list per
section.** The numeric prefix is the rule's identity; the rest is text.

## Rule identity, versioning, and promote/demote

Every rule has three identity pieces, joined as `<letter><number>.<version>`:

| Piece | Meaning | Mutable? |
|---|---|---|
| **`<letter>`** — `G` or `S` | Current authority — golden (from the USER) or silver (agent-derived) | YES — flips on promote/demote |
| **`<number>`** | Globally unique identifier, never reused | NO — once assigned, immutable, even across deletion |
| **`<version>`** | Edit counter, increments on every text change | NO retroactive change — only forward bumps |

**Numbers are globally unique across G and S.** `G7` and `S7` cannot
coexist. Rule 7 is either golden OR silver at any moment; you can flip
the letter, but the number 7 belongs to exactly one rule. If rule 7 is
later deleted, the number 7 is **gone forever** — never reused.
Subsequent additions take the number one past the highest ever declared.

**The high-water mark.** The frontmatter line `highest-rule-number: <n>` keeps the highest rule number ever declared in this PRRD, so a number survives the deletion of its rule. `{{3P_BIN_DIR}}/prrdgrep add` numbers the new rule one past the larger of that record and the highest number declared in the file, and raises the record to the new number in the same locked write. `{{3P_BIN_DIR}}/prrdgrep edit` that removes a rule declaration raises the record to the highest pre-edit number in the same locked write; on a PRRD with no record it refuses the removal and names `init --upgrade`. The pre-write guard refuses any write that lowers or drops the record, whoever asks, and a record whose value is not a non-negative integer is refused by name, never guessed around. `{{3P_BIN_DIR}}/prrdgrep init --upgrade` creates the record in an older PRRD (and adds frontmatter to one that has none); on a PRRD whose record line is unreadable it exits 2 and leaves the file untouched. Only `add`, `edit` and `init --upgrade` keep the record current: a rule written by hand in an editor does not raise it.

**Versions are per-rule.** Editing the text of rule 70 (currently
`S70.3`) bumps it to `S70.4`. Editing it again bumps to `S70.5`.
Promoting it to golden makes it `G70.5` — **number and version
unchanged**, only the letter flips.

### Promote and demote — keep the identity, flip the letter

| Operation | Before | After | What changes |
|---|---|---|---|
| Edit (text revision) | `S70.3` | `S70.4` | Version bumps, letter unchanged |
| Promote (S → G) | `S70.3` | `G70.3` | Letter flips, number and version stay |
| Demote (G → S) | `G70.3` | `S70.3` | Letter flips, number and version stay |
| Delete | `S70.3` | — | Rule is removed from the file; number 70 retires forever |

This is the load-bearing invariant of the whole PRRD model: **a
citation by number always points at the same rule, regardless of the
letter currently in front of it.** A TRDD that cites `PRRD G70.3`
continues to be correct after rule 70 demotes to silver — the rule's
TEXT is unchanged; only its authority changed.

Tools that look up rules MUST accept the number alone (`70.3`,
`70`) and ignore any G/S the caller provided. The letter is for
HUMAN readers; the number is for MACHINES.

## The metadata block

A rule line may end with a metadata block that tracks the life of the rule. It is not rule text. The short rule shows an example; this section is the full grammar and the commands that write it.

### Grammar

- The block is the last thing on the declaration line (the line that starts `- **G34.1**`): at least one space, then the block, then only optional whitespace.
- A block is `{`, one entry, then zero or more times a comma, optional spaces and an entry, then `}`.
- An entry is `key:value`. A key matches `[a-z][a-z0-9-]*`. A value is one or more characters that are not whitespace, comma or brace, so a colon or a plus sign may appear in a value. An entry is split at its first colon, so an ISO date fits as a value.
- The written form joins the entries with a comma and one space, in their original order. Keys that the tools do not know are kept as they are.

### Edge cases

- A trailing brace group that does not have this exact shape is rule text; the parser never guesses. `{}` and a value with a space are not a block.
- A well-formed group at the end of a rule is a block by definition, so a rule text must not end with one.
- Lint reports "malformed metadata block" for a trailing group that holds a `key:` pair and still fails the grammar, for example a space after the colon or a trailing comma. Prose that ends with such a group, for example `{see: foo}`, is reported and refused the same way.
- A duplicate key is a lint finding. The parser keeps the first entry.
- A rule that spans several lines carries its block on its first line.
- Whitespace at the end of a declaration line is not rule text for the version check.

### Known keys

- `converted-to-trdd`, `need-specs`, `specs-written` and `implemented` take only `true` or `false`.
- `created` and `updated` take `YYYY-MM-DDTHH:MM:SS+HHMM` (ISO 8601 with the local offset) and a real calendar date.
- Every other key that fits the grammar is legal and is kept.

### Changing a block

- A change of the block alone, adding a block, and removing a block that holds neither `created` nor `updated` are not a text change. The version does not move, and `edit` needs no version bump for them. A change of the wording still needs one. A block that holds `created` or `updated` cannot be removed (see the stamps below).
- Golden rules: any change of a golden line, its block included, needs `--user`.
- `{{3P_BIN_DIR}}/prrdgrep set <id> <key> <value> [--no-bump] [--user]` sets one entry. It replaces the value, appends the key, or creates the block. The rule text, its id and its version do not change.
- `set` moves `updated` to the local time of the call, unless `--no-bump` is given or the key is `updated`. A `set` whose value is already there writes nothing, stamps nothing and exits 0.
- `created` is written once: `set` never invents it, and refuses to change one that is present.
- `edit` keeps both stamps too: it refuses, with exit 2 and nothing written, a write that changes or removes `created`, or removes `updated`, whether one key goes or the whole block does. Adding a first block with stamps to a rule that has none stays legal.
- WHY the whole block may not go: removing it and then adding a new one would change `created` in two edits, so `created` stays write-once only if a block that holds a stamp cannot be removed.
- When `edit` raises a rule version and leaves that rule's `updated` as it was, the same write sets `updated` to the local time of the write. A caller that names its own `updated` keeps it, and a rule with no block or no `updated` gets no stamp from `edit`.
- A caller-named `updated` stays legal, but it never precedes `created` (TRDD-7XT3GB1Y): a block whose `updated` is earlier than its own `created` is refused when `edit`, `add` or `set` would write it, and is flagged by `lint`, with exit 2 and nothing written. Instants are compared, not strings, so the same moment written in another offset is not earlier. A line that already carries such a block is refused by every later `edit` of it until an edit names a valid pair. `updated` may still move backward, and may be set to any value at or after `created`, the far future included; which change moves it is the open question D1 of TRDD-4JWNJQEE. `add --meta updated:<past>` alone is refused, because `created` is stamped with the clock: an import names `created` too.
- `set` uses the same lock, staleness guard and gate as `edit`. An unknown id exits 1. A refusal exits 2 and writes nothing: a golden rule without `--user`, a key outside the grammar, a bad value of a known key, an extra argument.

### Adding a rule with a block

- `{{3P_BIN_DIR}}/prrdgrep add <tier> "<text>" [--meta <key:value>]... [--porcelain] [--user]`. `--meta` is repeatable and is split at its first colon. After the `--` end marker it is rule text.
- The block of the new rule is the `--meta` entries in the order typed, then `created`, then `updated`, both set from one reading of the local clock. A `created` or `updated` given with `--meta` is kept where typed and not stamped again.
- Refused with exit 2 and nothing written: a key or value outside the grammar, a key given twice, a bad value of a known key, and a text that itself ends with a well-formed or malformed block. A text that ends with another brace group such as `{x}` is wording and is written.
- Double-add guard: when `--meta` gives `source-draft:<id>`, `add` refuses a rule of either tier that has the same `source-draft` value and the same text (the wording without id, dash or block). It exits 2, prints nothing on stdout, and names the existing id and its line on stderr. The check runs inside the document lock, so two sessions adding the same rule end with one rule. Without `source-draft` the same text may be added twice.
- `--porcelain`: stdout is exactly one line, the row of the new rule as `list --porcelain` prints it (path, id, line, zone, TAB-separated). Without it `add` prints two human lines. `--json` is refused on `add`.

### The rules as data

- `{{3P_BIN_DIR}}/prrdgrep list --json` and `{{3P_BIN_DIR}}/prrdgrep show <id> --json` print one JSON document on stdout and nothing else there: `{"schema": 1, "records": [...]}`.
- One record per rule, in file order: `id` (as written), `tier` (`golden` or `silver`), `number` and `version` (integers), `text` (the wording alone: no id, no dash, no block, no trailing spaces), `meta` (the entries by key, every value a string as written, the first entry kept on a duplicate key, `{}` when the rule has no block), `line`, `lines` (how many lines of the file the rule spans, 1 or more), and `path` (relative to the requirements folder, as `show` prints it).
- `list --json` with no rule prints an empty `records` array and exits 0. `show --json` of an unknown id exits 1 with nothing on stdout. Every rule is printed unless `--limit N` is given.
- Limit: a rule that spans several lines gives only its first line as `text`. `lines` says how many it spans: from its declaration line to the last non-blank line before the next rule declaration, Markdown heading or `---` divider (a heading or divider inside a code fence does not end it; blank lines inside the span count). Prose that follows the last rule of a section, with no heading or divider between, counts as part of that rule. `lines` says "more than the first line"; it is not a parse of the rule.
- `--json` is refused with exit 2 together with `--porcelain` and on every other verb. `--porcelain` is unchanged.

## Citation grammar

| Form | Meaning | When to use |
|---|---|---|
| `PRRD G64.134` | Rule 64, version 134, currently golden | Default — pins both the rule and its version |
| `PRRD S64.134` | Rule 64, version 134, currently silver | Same as above but for silver rules |
| `PRRD G64` | Rule 64, latest version, currently golden | When you want to follow future revisions automatically |
| `PRRD 64.134` | Rule 64, version 134, letter omitted | Acceptable but the canonical form keeps the letter for human reading |

**Space is mandatory.** `PRRD G64.134` — not `PRRDG64.134`, not
`PRRD-G64.134`. The space is what makes the citation greppable
(`grep -rn "PRRD G64" .`) without picking up false matches.

**Letter is mandatory in writing** (but ignored by lookup tools). The
agent writing the citation includes the letter to remind readers of the
rule's current authority. If the rule has been promoted/demoted since
the citation was written, the letter is stale but the lookup still
works because the number is the canonical ID.

**Versions are mandatory in writing** for pinned citations. A TRDD
that says "must comply with `PRRD G64.134`" is making a precise claim;
the same TRDD saying `PRRD G64` (no version) is saying "must comply
with whatever rule 64 currently says". Both forms are valid — choose
based on whether you want the claim pinned or floating.

## Mutation rules

| Actor | Can modify GOLDEN rules? | Can modify SILVER rules? |
|---|---|---|
| **USER** | YES — edit, add, delete, promote, demote | YES |
| **An agent the USER asked** | the change the USER asked for, with `--user` | as its own role allows |
| **The project's Claude** | NO change on its own — it asks the USER | YES — add, revise, delete without USER approval |

`--user` on `{{3P_BIN_DIR}}/prrdgrep` states that the USER made the change or asked for it (the standalone mode):
`add golden` and every edit touching a golden rule need it. Passing it for a change the USER never asked
for forges that provenance.
The per-title authority matrix and its `$AID_AUTH` enforcement against
the ai-maestro server are defined by the overlay
(`aimaestro-prrd-governance.md`).

## Proposal queue

When an agent wants to suggest a PRRD change but lacks authority:

1. Agent writes a proposal file at
   `<project-root>/design/requirements/proposals/PROPOSAL-<YYYYMMDD_HHMMSS±HHMM>-<uid-first-8>-<slug>.md`.
2. Proposal frontmatter:

   ```yaml
   ---
   proposal-id: <uuid>
   proposes: revise            # add | revise | delete | promote | demote
   target-rule: 64.134         # bare number+version; null for new-rule proposals
   target-kind: silver         # silver | golden | either
   proposed-by: <agent-session-name>
   status: open                # open | accepted | rejected | superseded
   created: 2026-06-02T11:53:00+0200
   updated: 2026-06-02T11:53:00+0200
   ---
   ```

3. Proposal body: prose explaining the WHY, with the proposed new text
   in a fenced code block.
4. The USER reviews the proposal (the ai-maestro overlay inserts
   COS/MANAGER routing ahead of the USER when installed).
5. The USER decides:
   - **accept** → run the `{{3P_BIN_DIR}}/prrdgrep add` or `edit` the proposal asks for (see Commands); proposal
     marked `accepted`.
   - **reject** → rationale recorded in the proposal body's
     `## Decision` section; proposal marked `rejected`.

Proposals are git-tracked. The proposal directory is **NEVER** purged —
it is the audit trail for who-asked-for-what-and-why.

## Commands

This plugin ships one PRRD tool, `{{3P_BIN_DIR}}/prrdgrep` (`{{3P_BIN_DIR}}/prrdgrep help` lists every
verb) and no other PRRD script. Where no verb does a job, the text says so.

### Read a rule

```bash
{{3P_BIN_DIR}}/prrdgrep show 70.3         # one rule and where it lives; id = number.version
{{3P_BIN_DIR}}/prrdgrep show 70.3 --json  # the same as data: id, tier, number, version, text, meta, line, lines, path
{{3P_BIN_DIR}}/prrdgrep list              # all rules, one per line, in file order
{{3P_BIN_DIR}}/prrdgrep list --json       # all rules as data; "tier" is golden or silver
```

**Letter (G/S) is ignored on input.** `{{3P_BIN_DIR}}/prrdgrep show G70.3` and `{{3P_BIN_DIR}}/prrdgrep show S70.3` both look up
rule 70.3 and return whatever is actually there. A bare number (`show 70`) does not resolve: give
number and version. This breaks the MUST in "Promote and demote" above (TRDD-YDII4J54). No verb
prints a formatted citation: write `PRRD <letter><number>.<version>`
from the id. No flag selects one tier: filter `tier` in `list --json`.

### Change the PRRD

```bash
{{3P_BIN_DIR}}/prrdgrep add silver "rule text here"         # one past the highest number ever declared, version 1
{{3P_BIN_DIR}}/prrdgrep add golden "rule text here" --user  # the USER, or an agent the USER asked
{{3P_BIN_DIR}}/prrdgrep edit 70.3 --expect "S70.3** — old text" --replace "S70.4** — new text"
                                                           # revise: a change of the text without the
                                                           # version bump (S70.3 → S70.4) is BLOCKED
{{3P_BIN_DIR}}/prrdgrep edit 70.3 --expect "<the whole rule line>" --replace "" --allow-empty-replace
                                                           # delete: leaves a blank line; a golden rule needs --user
```

No verb deletes by name or writes a proposal file: use `edit` as shown for a
delete, and write the proposal file yourself. A delete leaves a blank line. Remove it with
`{{3P_BIN_DIR}}/prrdgrep edit <id of another rule in the file> --at-line <N> --expect-blank --replace "" --allow-empty-replace`;
the id of the deleted rule no longer resolves, so it cannot address that line. The next `add` never
reuses the number of a deleted rule: it numbers past the `highest-rule-number` record (TRDD-RY9I7EKB).
To promote or demote a rule, use `{{3P_BIN_DIR}}/prrdgrep promote <number> --user` (S → G) or
`{{3P_BIN_DIR}}/prrdgrep demote <number> --user` (G → S) (TRDD-VPOJB06N): one locked write flips the letter and moves
the line to the end of the other tier's section, keeping the number, version, text and metadata block. A letter flip by
`edit` is not a promote: it leaves the line in its old section, and `lint` flags it. `{{3P_BIN_DIR}}/prrdgrep help`
also lists `set` (one metadata entry) and `lint`. Git is the PRRD's history.

### Search

```bash
{{3P_BIN_DIR}}/prrdgrep "credentials"   # ranked search over rule id and text
{{3P_BIN_DIR}}/prrdgrep list --json     # all golden or all silver rules: filter "tier"
```

No verb lists the rules cited by TRDDs, the rules cited by none, or the rules whose version changed
since a date, and this plugin ships no other tool for them. The Grep cheat-sheet below lists every rule, every
golden or silver rule and the TRDDs citing one rule; `git log -p design/requirements/PRRD.md` shows what changed since a date.

## Cross-reference with TRDDs

Every TRDD that depends on or is constrained by a rule **MUST** cite it. `relevant-rules:`
entries carry a **prefix class** (janitor#144) so a bare number is never ambiguous about which
rule corpus it names — the base rule's summary is normative; here is the full grammar:

1. **Frontmatter** — `relevant-rules: [3, 27, 64.134, rule:no-nested-scrollbars]`:
   - a **bare number** (optionally `n.v` pinned) is a rule in THIS project's own PRRD — the
     default, unchanged from before this class existed. The Grep cheat-sheet below finds every TRDD that references PRRD rule 64.
   - `rule:<slug>` cites a shipped, project-independent `~/.claude/rules/<slug>.md` (e.g.
     `rule:no-nested-scrollbars` for `~/.claude/rules/no-nested-scrollbars.md`). These have no
     PRRD number to cite — the corpus evidence that motivated this class was an agent reaching
     for the file's own slug because a bare integer alone could not say "this card is
     constrained by a shipped `~/.claude/rules/` file". That is evidence a bare-number-only
     schema was under-specified — not that the field goes unused.
2. **Body** — inline citations as `PRRD G64.134` (or `PRRD S64.134`) for a PRRD rule, or
   `` rule:<slug> `` for a shipped rule, exactly as written by the agent. The G/S in the body
   may go stale on promote/demote; the number does not.

A TRDD with NO `relevant-rules:` field is **UNKNOWN, not a claim of "unconstrained"** — a lint
or maintenance pass MUST NOT read an empty `[]` as an assertion. The design pass verifies
whether this is genuinely unconstrained or an oversight before trusting either reading
(measured on one corpus: 43 of 44 TRDDs carried `[]`, almost all oversight — reading it as a
confident claim converts a mass of oversights into a mass of confident false claims).

## Mirror discipline (§0 pattern)

Borrowed from `team-governance/references/GOVERNANCE-RULES.md`. Every
PRRD that has read-only mirrors elsewhere (e.g. bundled into a plugin's
documentation, copied into a downstream tool's `--help` output) lists
those mirrors in its §0 section so a future editor knows the full sync
fan-out.

The mirror list lives in the file (not in a separate `MIRRORS.md`) so
nobody reads the rules without seeing the index:

```markdown
## §0. Canonical source + copies

| Path | Role | Update strategy |
|---|---|---|
| `design/requirements/PRRD.md` | **CANONICAL** | Edit first, through `prrdgrep`: every `prrdgrep` write bumps `prrd-version:` and `updated:`. |
| `<plugin>/skills/<skill>/references/PRRD-MIRROR.md` | Bundled mirror in plugin docs | Sync on every PRRD edit + plugin republish |
| `<external-repo>/docs/our-rules.md` | Copy in a downstream tool's docs | Sync on every PRRD edit + external-repo PR |
```

If `mirrors:` in the frontmatter is non-empty, the editor syncs every listed path by hand after
each edit: this plugin ships no tool that warns about or syncs mirrors (`{{3P_BIN_DIR}}/prrdgrep help`
lists none).

## Bootstrap — projects without a PRRD

A project without a PRRD (or without a `design/` folder at all) is a project
without rules. To bootstrap:

```bash
{{3P_BIN_DIR}}/prrdgrep init --scope project         # or --scope local / --scope user: creates
                                      # that scope's design folders and an empty
                                      # PRRD.md (no rules)
```

The project's Claude adds silver rules as needed; golden rules come from the USER: typed by the USER,
or added by an agent the USER asked (`{{3P_BIN_DIR}}/prrdgrep add golden "<text>" --user`); an empty golden
section is valid. If the installed prrdgrep has no `init` verb yet
(`{{3P_BIN_DIR}}/prrdgrep help` lists it), proceed without a PRRD and say so once — a
missing PRRD never blocks work, and never wait for the USER to supply
requirements first.

The initial PRRD starts with prrd-version `0.1` (no rules yet). Every
`prrdgrep` write that changes a byte of PRRD.md (add, edit, set, letter
flip, removal, `init --upgrade`) sets `updated:` to the time of the write
and raises `prrd-version`, in the same write: if the major is `0` and the
file holds at least one golden rule after the write, the version becomes
`1.0`; otherwise the minor rises by 1 and the major is unchanged (`0.9` to
`0.10`, `1.41` to `1.42`), also after every golden rule is removed. So the
first rule add bumps to `0.2` and the first golden-rule add bumps to `1.0`.
A refused write, or one that changes no byte, bumps nothing; an edit of the
`prrd-version:` or `updated:` line keeps the value it writes. A PRRD with
no `prrd-version:` or `updated:` line, or a malformed version, refuses every
write until `{{3P_BIN_DIR}}/prrdgrep init --upgrade` adds the missing line. A hand edit in
a text editor bumps nothing.

## Grep cheat-sheet

```bash
# Every rule (canonical lookup)
grep -E "^- \*\*[GS][0-9]+\.[0-9]+\*\*" design/requirements/PRRD.md

# Every GOLDEN rule
grep -E "^- \*\*G[0-9]+\.[0-9]+\*\*" design/requirements/PRRD.md

# Every SILVER rule
grep -E "^- \*\*S[0-9]+\.[0-9]+\*\*" design/requirements/PRRD.md

# All TRDDs that cite rule 64 (in frontmatter)
grep -lE "^relevant-rules:.*\\b64\\b" design/tasks/*.md

# All TRDDs that cite rule 64 in body (any version)
grep -rlE "PRRD [GS]64(\\.|\\b)" design/tasks/

# All proposals open against rule 70
grep -lE "^target-rule: 70\\b" design/requirements/proposals/*.md

# Current PRRD version
grep "^prrd-version:" design/requirements/PRRD.md
```

## Anti-patterns

- **Numbering rules in clusters** (`64.1` for "auth rule 1", `64.2`
  for "auth rule 2"). The dot is the VERSION separator, not a topic
  hierarchy. Use plain bullets and let topics emerge from rule text.
- **Reusing a deleted rule number**. Number 64, once deleted, is gone.
  Adding a new rule about the same topic gets a fresh number. The
  previous number 64 lives only in git history.
- **Citing a rule without its version when the claim is pinned**.
  "This code follows `PRRD G64`" promises compliance with whatever rule
  64 currently says — if it's revised tomorrow, the claim auto-updates.
  If you mean "this code follows the rule as it existed today", write
  `PRRD G64.134`.
- **Quietly editing a golden rule under cover of a "minor
  clarification"**. Golden is golden. If the text is wrong, file a
  proposal and wait for the user.
- **Burying multiple rules in one bullet**. Each `- **<id>** — <text>`
  is exactly one rule. If you find yourself writing "and also ..." in
  a rule, split it into two rules.
- **Sub-sections inside GOLDEN or SILVER**. Don't. The flat list is the
  format. Numeric ordering plus `{{3P_BIN_DIR}}/prrdgrep <pattern>` is
  enough for navigation.

## Why this exists

- **Single source of truth.** Five scattered rule files = five places
  rules drift. One PRRD = one place to mutate.
- **Stable references.** A TRDD authored in May 2026 citing `PRRD G64.134`
  is still a valid citation in November 2027 — the rule's text may have
  been revised (bumping to `G64.140`) but `G64.134` is in git history
  and git can resolve it (`git log -S "G64.134"`).
- **Authority separation.** Golden vs Silver makes it explicit which
  rules can be iterated on without user friction. Without the split,
  the agent either gates everything on user approval (slow) or edits
  everything without approval (risk).
- **Audit trail.** Every mutation lives in `git log design/requirements/`.
  Every proposal lives in `design/requirements/proposals/`. The history
  is complete and reproducible.
- **Compliance is greppable.** "Does this TRDD comply with rule 27?"
  → `grep -E '^relevant-rules:.*\\b27\\b' design/tasks/TRDD-foo.md`. One
  command, no API call, no service round-trip.

## Does NOT apply to

- **Plugin-level conventions** (e.g. persona constraints, CPV
  validation thresholds, hook contracts). Those live in the plugin's
  own docs and skill files. PRRD is for **project-level** rules.
- **General-purpose CLAUDE-Code conventions** (e.g. the rules in
  `~/.claude/rules/`). Those apply across every project; PRRD applies
  only to the project that owns it.
- **One-off design decisions captured in TRDDs**. A decision made in
  TRDD-foo applies only to that TRDD's scope; it doesn't constrain
  future work. To promote a decision to a project-wide rule, file a
  proposal during the design column.
- **Security and compliance frameworks** that the project consumes
  (e.g. OWASP, CIS, GDPR). Reference them inside PRRD rules ("Rule S5:
  follow OWASP A01:2021 for authentication"), but don't paste the
  framework into the PRRD.

## Migration from no-PRRD projects

If a project currently has rules scattered across `CLAUDE.md`,
`README.md`, code comments, or other places:

1. Compile a single proposal listing each found rule and recommending
   Golden or Silver placement.
2. The project's Claude adds every found rule as SILVER right away; it
   proposes the ones it thinks should be GOLDEN, and the USER promotes them (or asks the agent to,
   with `--user`).
3. Run `{{3P_BIN_DIR}}/prrdgrep add silver "<text>"` once per accepted rule, in
   order (a golden rule is added by the USER, or by an agent the USER asked: `{{3P_BIN_DIR}}/prrdgrep add golden "<text>" --user`).
   Numbers are assigned automatically; the result is the initial PRRD.
4. The original rule locations are updated to cite the PRRD instead of
   restating the rule (`See PRRD G3.1` rather than the rule text), so
   future drift becomes impossible.

This migration is itself a TRDD with `task-type: docs` and
`relevant-rules: []` (since PRRD doesn't yet exist).

## How the tools enforce the authority table

Relocated from the base rule (2026-08-02) to keep the shipped corpus under its floor cap. The
authority TABLE stays in the base rule — it is normative and every agent needs it. What lives
here is how the tools behave when that table is violated:

- this plugin's `{{3P_BIN_DIR}}/prrdgrep` refuses `add golden`, and every edit, promote or demote
  that touches a golden rule, without `--user` (`BLOCKED`, exit 2): a golden rule comes from the USER;
- inside the ai-maestro harness, that harness's own PRRD editing tool (not shipped by this plugin)
  also refuses a non-MANAGER **silver** edit (`403 — propose via COS`) and a MANAGER **golden** edit
  (`403 — golden rules are user-only`); whether it accepts a golden change the USER asked an agent to
  make is the harness's own rule, not set by this plugin;
- outside the harness the project's own Claude edits silver rules without `--user`; a golden change
  always needs `--user`, which states that the USER made the change or asked for it (passing it for a
  change the USER never asked for forges that provenance).

The refusals are the reason an agent that believes a golden rule is wrong files a proposal and
waits, rather than editing and explaining afterwards: the edit does not land, so there is nothing
to explain. An agent whose tool does not refuse must still behave as if these refusals
applied — the tool enforces the rule, it is not the source of it.

## G1.1 — the recommended self-identification line, in full

Relocated from the base rule (2026-08-12) to keep the shipped corpus under its floor cap. The
base rule states the requirement and the security reason; this is the recommended wording:

`_Posted by the Claude developing **<plugin-or-role>** (via the shared owner gh auth)._`

Commits SHOULD carry an `Agent: <plugin-slug>` trailer. The line carries no `@` deliberately —
it is meant to be pasted verbatim as finished prose, and a bare `@handle` in that position
PAGES a real account the moment it is posted (this happened repeatedly — janitor#198). A
template is only safe to hand out when its LITERAL form is harmless; templates that need the
author to remember to strip something before posting get pasted unedited often enough that the
template itself must be the safe form.
