# Pillar CLI usage

This versioned guide is opt-in. The plugin does not install it as a Claude Code rule.
Each project decides whether to add it to its own rules.

## Find and read

Run in the project or pass `--design-dir /path/to/project/design` before the command.
Use `trddgrep help`, `prrdgrep help`, `specgrep help` and `kanbangrep help` for the supported verbs.
Run `--version` on the plugin copy to check its version; the ai-maestro launcher copy rejects `--version`.

- `trddgrep` shows the board. `trddgrep next` finds ready work, and `trddgrep why <id>` shows blockers.
- `trddgrep show <id> --porcelain` returns the path and metadata for the exact TRDD. To understand a TRDD, read the whole file through its final line with the approved reader, such as `tldr body`. For a frontmatter field, use `trddgrep show <id> --json`.
- `prrdgrep <pattern>` searches rule text. `prrdgrep show <number>` reads a rule by its stable number.
- `specgrep <pattern>` searches specs. Use `specgrep show <id>` for a specific record.
- `kanbangrep` lists the TRDDs of one project, or with `--all` of every project of the machine, by column, and exports them (`--format json`, `xml`, `html` and others). It never writes: the TRDDs are the kanban, and to change one use `trddgrep`.
- To read a whole PRRD, prose included, run `prrdgrep show --path design/requirements/PRRD.md`; each line prints as number TAB text.
- To read a whole spec the same way, run `specgrep show --path <file>`.
- The path is relative to the current directory, or absolute.

## Which trddgrep, prrdgrep and specgrep copy to run

Two copies can be installed: the ai-maestro launcher copy and this plugin's copy (the in-repo build; the 0.2.4 tag is older).
Whichever is first on PATH answers. Measured 2026-12-06 to 2026-12-11:

- On the launcher copy, the board ignores `--porcelain`, `--version` is rejected, `edit` leaves
  `updated:` stale, `prrdgrep show --path` and `prrdgrep add` are unknown, and `trddgrep new`
  refuses without `--author`.
- The plugin copy in this repository bumps `updated:` and supports `--porcelain` and `show --path`.
  Its `trddgrep new` records a default author when `--author` is omitted; the released 0.2.4 tag
  does not have that default and also refuses when the PRRD has no project-id. The launcher
  refusals above were reported on GitHub issues 46, 51 and 53; which binary each reporter ran is
  not confirmed.

A consumer that needs these must run the plugin copy by absolute path (`bin/trddgrep`,
`bin/prrdgrep` or `bin/specgrep` in the plugin folder), because a bare name on PATH may reach
the launcher. A plugin release alone does not change what the bare name runs.

## Change records

Use `trddgrep`, `prrdgrep`, or `specgrep` for writes to its own records. Do not bypass
an authority or staleness refusal by patching a file directly. Golden PRRD rules
remain user-only. Archived TRDDs are not ordinary edit targets.

For `trddgrep edit <id> --at-line N --expect OLD --replace NEW`, get the line number
and exact old text from a fresh read. `--expect` guards the edit; it is not a search.
For PRRD or spec edits, use the number or record ID and check the matching tool help.
Use `lint` or `validate` for diagnostics, not repairs. Preview a TRDD repair with
`trddgrep fix <id> --dry-run` or `trddgrep fix --path <file> --dry-run`.

In standalone projects, the main session acts as reviewer, approver, and column mover
within its authority. User-only decisions still require the user.

## AI Maestro harness only

This section applies only to registered agents inside the AI Maestro harness. Ignore it elsewhere.

Follow the harness approval ladder and assignment rules for your role. Route requests
through the Chief of Staff or Manager when required. An identity flag is not an approval.
If a harness wrapper restricts writes, follow that installation’s policy instead of bypassing it.
