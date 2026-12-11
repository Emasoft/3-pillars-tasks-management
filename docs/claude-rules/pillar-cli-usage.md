# Pillar CLI usage

This versioned guide is opt-in. The plugin does not install it as a Claude Code rule.
Each project decides whether to add it to its own rules.

## Find and read

Run in the project or pass `--design-dir /path/to/project/design` before the command.
Use `trddgrep help`, `prrdgrep help`, and `specgrep help` for the supported verbs.
Run `--version` on the tool you invoke to check which version is on your PATH.

- `trddgrep` shows the board. `trddgrep next` finds ready work, and `trddgrep why <id>` shows blockers.
- `trddgrep show <id> --porcelain` returns the path and metadata for the exact TRDD. To understand a TRDD, read the whole file through its final line with the approved reader, such as `tldr body`. For a frontmatter field, use `trddgrep show <id> --json`.
- `prrdgrep <pattern>` searches rule text. `prrdgrep show <number>` reads a rule by its stable number.
- `specgrep <pattern>` searches specs. Use `specgrep show <id>` for a specific record.
- To read a whole PRRD, prose included, run `prrdgrep show --path design/requirements/PRRD.md`; each line prints as number TAB text.
- To read a whole spec the same way, run `specgrep show --path <file>`.
- The path is relative to the current directory, or absolute.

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
