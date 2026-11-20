# 3-pillars-tasks-management

A Claude Code plugin that ships the offline tooling of the **3-pillars design system**: tasks, rules and specs kept as plain Markdown files in a project's `design/` folder, and three command-line tools to query and edit them safely.

| Pillar | What it is | Tool |
|---|---|---|
| **TRDD** (Task Requirement Design Document) | One Markdown card per task, with a YAML frontmatter (`column:` is its state). | `trddgrep` |
| **PRRD** (Project Requirements and Rules Document) | The one rules file of a project, `design/requirements/PRRD.md`; rules have golden and silver tiers. | `prrdgrep` |
| **Specs** | Normative specification documents under `design/specs/`. | `specgrep` |

The kanban board is not a separate database: it is a **view over the TRDD cards**. A card's column is its `column:` frontmatter field, and moving a card is `trddgrep move`. Nothing needs a server.

## Install

```
/plugin marketplace add Emasoft/emasoft-plugins
/plugin install 3-pillars-tasks-management@emasoft-plugins
```

User scope is recommended: the tools and rules are useful in every project.

### Requirements

- **Node 22 to 26** (`scripts/find-node.sh` picks one from PATH, Homebrew, `/usr/local/bin/node`, nvm or fnm; the `engines` range of `package.json` is `>=22.0.0 <27.0.0`). When none of those holds one, each launcher prints `needs Node 22-26 (better-sqlite3 native build range); none found` and exits 2.
- `bash`, and macOS or Linux.
- **npm**, once: the first SessionStart runs `scripts/ensure-deps.sh`, which installs `better-sqlite3` (a native addon, used for the index) into the plugin data directory, and reinstalls it when the Node ABI changes. When it cannot be installed or does not match the Node in use, `trddgrep` still answers by walking the corpus (`--no-index`); the launcher says so on stderr.
- When `npm` itself is missing, `scripts/ensure-deps.sh` prints `npm not found; cannot install better-sqlite3` and the session carries on without the index, which is the same fallback. The rules installer has its own, looser requirement: `scripts/install-rules.sh` accepts any Node from 18 up (no native module), and prints `no Node >= 18 found` and exits 0 when it finds none.

The three tools are self-contained bundles in `dist/`; everything else they need is bundled except `better-sqlite3` (see `NOTICE`).

## The three tools

`bin/trddgrep`, `bin/prrdgrep` and `bin/specgrep` are launchers of the bundles. Put the flag before the verb when pointing at another corpus: `trddgrep --design-dir <dir> help`. A bare `trddgrep` on your PATH may be a different tool on some hosts: another copy of `trddgrep`, `prrdgrep` or `specgrep` (for example another product's launcher) can come first on PATH, and then the examples in this README run that copy. This plugin's own launchers are the shims in `<CLAUDE_PLUGIN_DATA>/bin/` (see "What SessionStart installs"), and the installed rules name them by that absolute path; for scripts use that path or the launcher by path.

```
trddgrep help      prrdgrep help      specgrep help      # the full, authoritative usage
<tool> --version   # prints "3-pillars-tasks-management <version>"; it must be the only argument
```

**trddgrep** reads: *(no verb)* the board, `next`, `why <id>`, `unblocks <id>`, `roots`, `show <id>` (`--json` for one JSON object), `<pattern>` (ranked search; several words are one phrase), `lint`, `doctor` (an alias of `lint`), `validate` (the write gate), `env`, `index-verify`. It writes: `new`, `set`, `append`, `check-box`, `move`, `edit`, `fix`.

The board has no separate subcommand: a bare `trddgrep` prints it, and `trddgrep board` prints the byte-identical listing (measured) because `board` is the internal default verb; only the bare form is documented in `trddgrep help`.

**prrdgrep** and **specgrep**: *(no verb)* list, `show <id>`, `<pattern>`, `edit`, `lint` (alias `validate`), `env`; `prrdgrep` also has `init [--scope project|local|user]`, `add golden|silver "<text>"`, `promote <number> [--user]` and `demote <number> [--user]`. Golden rules come from the USER (added by the USER, by an agent the USER asked, or, in a project where the requirements-drafts mod converts drafts, written by the mod from a saved draft of the USER, through a subagent and a classifier model); silver rules are derived rules and safeguards the agent adds. `prrdgrep add golden` refuses with exit 2 unless the caller passes `--user`, which states that the USER made the change or asked for it; an agent that thinks a golden rule is wrong asks the USER. The same `--user` claim is needed for every `edit`, promote or demote that touches a golden rule.

Machine output: `--porcelain` prints TAB-separated rows (trddgrep: path, id, column, zone, title; prrdgrep and specgrep: path, id, line, zone) with no prose on stdout.

### Exit codes

| Code | Meaning |
|---|---|
| 0 | answered / clean |
| 1 | findings (`lint`, `validate`) or nothing matched |
| 2 | could not run: bad usage, an unknown or repeated flag, an extra or missing argument, a stale or illegal edit, no corpus found (prrdgrep and specgrep `lint` also exit 2 on an empty corpus) |
| 3 | partial answer: a card or document whose frontmatter could not be read (unparseable, or a language fence such as `---js`) was left out and named on stderr; 3 outranks 1 |
| 141 | the reader hung up early (a command such as `head -1` reading the tool output): the run ends with no message and no stack trace, because nothing can be printed to a closed stream. 141 is 128+SIGPIPE, what a shell reports for a SIGPIPE-killed process, and the answer really was cut short (TRDD-8WYTUN2F) |

Every write to a card, a PRRD or a spec goes through these tools; they hold a document lock and refuse a stale or illegal edit. Frontmatter is parsed as data only: it never executes code. A card whose frontmatter does not parse is refused by every write verb that reads a card (`set`, `append`, `check-box`, `move`, `archive`, and `fix`, which re-reads the header to repair it): nothing is written and the card stays byte-identical, the parse error and a ready-to-paste repair line go to stderr, and `trddgrep edit` is the repair path (TRDD-A56JNREB).

A caller that reads tool output must read stdout and stderr TOGETHER, with a timeout: the tools block on a pipe until their reader takes the output, so a lone reader, or a caller that reads one stream and then the other, can hang on a full pipe (TRDD-8WYTUN2F).

## Scopes, design roots and the index

| Scope | Design root | In git |
|---|---|---|
| project (default) | `<project>/design/`, found from the current directory by walking up to the git top level | yes |
| local | `<project>/.claude/local/design/` (a command started under `.claude/local` works on this corpus and never walks up to the project one) | no, gitignored |
| user | the first that applies: `$PILLARS_USER_DESIGN_DIR`; else `~/.claude/3-pillars/design/` | no |

`--design-dir <dir>` points a command at any corpus. `prrdgrep init` creates the `design/` tree and an empty PRRD for a scope. Every corpus `trddgrep` opens is registered in `~/.claude/3-pillars/corpora.json`, a cache that only `index-verify` marks `missing`; `prrdgrep` and `specgrep` neither read nor write it.

The SQLite index is a rebuildable cache, never the truth (the cards are):

- project: `<project>/design/project_scope_index_3ps.db` (the project `design/.gitignore` is made to ignore it)
- local: `~/.claude/projects/<slug>/design/local_scope_index_3ps.db`, where `<slug>` is the project directory slug [CC] uses under `~/.claude/projects/`: the project path as typed, with every character that is not a letter or a digit replaced by a dash (no collapsing, no realpath) — so `/Volumes/Disk/Code/my-project` becomes `-Volumes-Disk-Code-my-project`
- user: `~/.claude/3-pillars/design/user_scope_index_3ps.db`

`trddgrep index-verify [--repair]` checks and rebuilds it.

## What SessionStart installs

Two hooks run at each session start (`hooks/hooks.json`): `scripts/ensure-deps.sh` (the native dependency) and `scripts/install-rules.sh`, which installs:

- **Rules** into `<config dir>/rules/` (`$CLAUDE_CONFIG_DIR`, else `~/.claude`): `prrd-design-rules.md`, `trdd-design-tasks.md`, `universal-kanban.md`. Each starts with a first-line marker `<!-- 3-pillars-tasks-management:installed-rule version=... sha256=... -->`. A copy you edited is saved as `<name>.bak-<timestamp>` before it is replaced; a same-named file without a marker is left untouched and reported. A copy at the same or a newer version that names one or more DATA dirs, all existing and none of them this one, is left as it is, edited or not. A reference that fails to install (an error, not a refusal) means no rule is installed or updated in that session. The TRDD rule carries the standing rule that the TRDD is the unit of all work, and that every issue met while working becomes a TRDD in the turn it is met (step 16).
- **References** into `<CLAUDE_PLUGIN_DATA>/rules-reference/`, which the rules point at.
- **Tool shims** at `<CLAUDE_PLUGIN_DATA>/bin/{trddgrep,prrdgrep,specgrep}`: a stable path for scripts, refreshed at each SessionStart. [CC] passes `<config dir>/plugins/data/<plugin>-<marketplace>/` as that variable — `<config dir>` is `$CLAUDE_CONFIG_DIR` when set, else `~/.claude`; the plugin id has every character outside `[A-Za-z0-9_-]` replaced by `-`, so a marketplace called `emasoft-plugins` gives `…/plugins/data/3-pillars-tasks-management-emasoft-plugins/bin/`. Each shim bakes the launcher path and the plugin version, rewrites itself at SessionStart, never points back at an older version while that version is still on disk, and prints so and exits 2 when the launcher it bakes is gone rather than guessing another version. Putting that `bin/` on `PATH`, or symlinking one tool out of it, gives a stable name without committing to `~/.local/bin`.

With no `CLAUDE_PLUGIN_DATA` there is nowhere to write them, so nothing is installed at all.

## Uninstall

[CC] does not clean `<config dir>/rules/` when a plugin is removed, and no hook of the plugin runs after the uninstall. So run **`/3p-uninstall-rules`** *before* `/plugin uninstall 3-pillars-tasks-management`.

`/3p-uninstall-rules` removes ONLY files that carry the plugin marker on their first line: the three rules in `<config dir>/rules/`, the references under `<CLAUDE_PLUGIN_DATA>/rules-reference/`, and the tool shims in `<CLAUDE_PLUGIN_DATA>/bin/`. A copy you edited is first saved as `<name>.bak-<timestamp>` beside it and removed only after that backup reads back byte-identical; an unmarked file is left alone. A reference is removed only when its DATA dir is found — given by `--data-dir` or `CLAUDE_PLUGIN_DATA`, named by an installed rule, or a `<config dir>/plugins/data/3-pillars-tasks-management-*` directory — so references in any other DATA dir remain.

What remains in every case: `~/.claude/3-pillars/` (the corpus registry `corpora.json`, the USER design and its index) and, in each project, the `design/` folder with its index files (`*_index_3ps.db`) and the `design/.gitignore` line the tools put there.

## License

MIT, see `LICENSE`. Third-party software bundled into `dist/` or installed at run time is listed, with its license, in `NOTICE`.

## Known issues

- **An unedited rule copy is overwritten without a backup** — an installed rule copy whose body still matches the `sha256=` in its marker is replaced with no backup when the shipped text differs from it. A copy you edited is backed up first.

## Roadmap

- **Kanban viewer** — a read-only board view that renders the TRDD cards as columns. Not an editor; column moves still go through `trddgrep move`. Planned, not yet built.
