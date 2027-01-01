---
name: trdd-prrd-spec-commands
description: "Use when a question or a change is about TRDD cards, the kanban, the PRRD rules or the specs in a design/ folder: which tool answers it (trddgrep, prrdgrep, specgrep, kanbangrep), the command to run, and the traps. Examples: what is on the board, which cards are in dev in every project, what blocks this card, add a rule, export the kanban as JSON or HTML."
---

# The tools of the 3 pillars

The TRDD files are the kanban: a card's column is its `column:` field, and there is no second record of it. Read and write TRDDs, the PRRD and the specs only with these four tools. Never patch such a file by hand. The one exception is a header that has lost its opening or closing `---` line: no command adds it, and `trddgrep lint` names the file and the place.

## Which tool

| Question or task | Command |
|---|---|
| What is on the board of this project? | `trddgrep` |
| What can be worked on now? | `trddgrep next` |
| Which cards are in one column? | `trddgrep --column dev` |
| Which cards are in dev in every project of this machine? | `kanbangrep --all --column dev` |
| How many cards does each project have in each column? | `kanbangrep --all --counts` |
| Export the kanban for a program or a person | `kanbangrep --format json` (also `ndjson`, `xml`, `html`, `md`, `tsv`) |
| Find cards by a word | `trddgrep "login page"`, in every project `kanbangrep --all "login page"` |
| Read one card whole | `trddgrep cat <id>` |
| Why is a card blocked, and what does it hold up? | `trddgrep why <id>`, `trddgrep unblocks <id>` |
| Make a card | `trddgrep new --title "Fix login" --task-type bugfix --body-file card.md` |
| Move a card | `trddgrep move <id> testing --reason "why"` |
| Change one field, add a line, tick a box | `trddgrep set <id> priority 1`, `trddgrep append <id> Notes "- a line"`, `trddgrep check-box <id> 1` |
| Is every card in order? | `trddgrep lint` |
| What do the rules of the project say about a word? | `prrdgrep "credentials"` |
| Read one rule, all rules | `prrdgrep show 7`, `prrdgrep list` |
| Add a rule the main agent may set | `prrdgrep add silver "Run lint before commit"` |
| Find or read a clause of a spec | `specgrep "exit code"`, `specgrep show <clause>` |

`<tool> help` prints every verb and option of the copy that runs.

## Recipes

Take up the next card, and leave a trace of each step:

```bash
trddgrep next --limit 5
trddgrep cat <id>
trddgrep move <id> design --reason "taken up"
```

Make a card whose text holds quotes, backticks or `$`, without the shell changing it:

```bash
trddgrep new --title "Fix login" --task-type bugfix --body-file card.md
trddgrep append <id> Notes - < line.txt
```

Say what a card waits for. Its column and `blocked-by` follow by themselves:

```bash
trddgrep set <id> depends-on "[TRDD-<other>]"
```

Give the state of all projects to another program:

```bash
kanbangrep --all --format json
```

## Traps

- The tools take the `design/` folder of the current folder, or the nearest one above it. For another project pass `--design-dir <project>/design`. Never `cd` for it.
- An older copy of a tool may come first on PATH. `trddgrep env` then prints a line `shadowed-by=`. Run this plugin's copy by its path: `"${CLAUDE_PLUGIN_ROOT}/bin/trddgrep"`.
- `kanbangrep` only reads. To change a card use `trddgrep`.
- A move that skips columns is refused and names them. Walk the columns; `--allow-skip` with `--reason` is for the rare case where a step does not apply.
- `blocked` and `blocked-by` are never set by hand: they follow from `depends-on`.
- Golden rules of the PRRD belong to the user. An agent proposes and does not edit them.
- `edit` needs the line number and the exact old text from a fresh read (`trddgrep cat`). A refusal that begins with `STALE` means: read again, then repeat.
- An archived card takes no change. New work gets a new card.
- A subagent does not write in `design/`. It reports, and the main agent records.

## When it fails

Exit codes: 0 ok, 1 no match or findings, 2 refused or could not run, 3 a partial answer, because a file could not be read; stderr names it. A refusal over one misspelled word ends with `try:` and the corrected command. A program can add `--error-class` to get the kind of the refusal as the last line of stderr.
