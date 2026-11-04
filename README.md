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

- **Node 22 to 26** (`scripts/find-node.sh` picks one from PATH, Homebrew, `/usr/local`, nvm or fnm; the `engines` range of `package.json` is `>=22.0.0 <27.0.0`).
- `bash`, and macOS or Linux.
- `npm`, once: the first SessionStart runs `scripts/ensure-deps.sh`, which installs `better-sqlite3` (a native addon, used for the index) into the plugin data directory, and reinstalls it when the Node ABI changes. When it cannot be installed or does not match the Node in use, `trddgrep` still answers by walking the corpus (`--no-index`); the launcher says so on stderr.

The three tools are self-contained bundles in `dist/`; everything else they need is bundled except `better-sqlite3` (see `NOTICE`).

## The three tools

`bin/trddgrep`, `bin/prrdgrep` and `bin/specgrep` are launchers of the bundles. Put the flag before the verb when pointing at another corpus: `trddgrep --design-dir <dir> help`. A bare `trddgrep` on your PATH may be a different tool on some hosts; for scripts use the launcher by path, or the shim path listed under "What SessionStart installs".

```
trddgrep help      prrdgrep help      specgrep help      # the full, authoritative usage
<tool> --version                                         # prints "3-pillars-tasks-management <version>"
```

**trddgrep** reads: *(no verb)* the board, `next`, `why <id>`, `unblocks <id>`, `roots`, `show <id>` (`--json` for one JSON object), `<pattern>` (ranked search; several words are one phrase), `lint`, `validate` (the write gate), `env`, `index-verify`. It writes: `new`, `set`, `append`, `check-box`, `move`, `edit`, `fix`.

**prrdgrep** and **specgrep**: *(no verb)* list, `show <id>`, `<pattern>`, `edit`, `lint` (alias `validate`), `env`; `prrdgrep` also has `init [--scope project|local|user]` and `add golden|silver "<text>"`.

Machine output: `--porcelain` prints TAB-separated rows (trddgrep: path, id, column, zone, title; prrdgrep and specgrep: path, id, line, zone) with no prose on stdout.

### Exit codes

| Code | Meaning |
|---|---|
| 0 | answered / clean |
| 1 | findings (`lint`, `validate`) or nothing matched |
| 2 | could not run: bad usage, an unknown or repeated flag, an extra or missing argument, a stale or illegal edit, no corpus found (prrdgrep and specgrep `lint` also exit 2 on an empty corpus) |
| 3 | partial answer: a card or document whose frontmatter could not be read (unparseable, or a language fence such as `---js`) was left out and named on stderr; 3 outranks 1 |

Every write to a card, a PRRD or a spec goes through these tools; they hold a document lock and refuse a stale or illegal edit. Frontmatter is parsed as data only: it never executes code.

## Scopes, design roots and the index

| Scope | Design root | In git |
|---|---|---|
| project (default) | `<project>/design/`, found from the current directory by walking up to the git top level | yes |
| local | `<project>/.claude/local/design/` (a command started under `.claude/local` works on this corpus and never walks up to the project one) | no, gitignored |
| user | the first that applies: `$PILLARS_USER_DESIGN_DIR`; else the `design/` folder of the ai-maestro-janitor plugin data directory when that folder exists; else `~/.claude/3-pillars/design/` | no |

`--design-dir <dir>` points a command at any corpus. `prrdgrep init` creates the `design/` tree and an empty PRRD for a scope. Corpora the tools open are registered in `~/.claude/3-pillars/corpora.json`.

The SQLite index is a rebuildable cache, never the truth (the cards are):

- project: `<project>/design/project_scope_index_3ps.db` (the project `design/.gitignore` is made to ignore it)
- local: `~/.claude/projects/<slug>/design/local_scope_index_3ps.db`
- user: `~/.claude/3-pillars/design/user_scope_index_3ps.db`

`trddgrep index-verify [--repair]` checks and rebuilds it.

## What SessionStart installs

Two hooks run at each session start (`hooks/hooks.json`): `scripts/ensure-deps.sh` (the native dependency) and `scripts/install-rules.sh`, which installs:

- **Rules** into `<config dir>/rules/` (`$CLAUDE_CONFIG_DIR`, else `~/.claude`): `prrd-design-rules.md`, `trdd-design-tasks.md`, `universal-kanban.md`. Each starts with a first-line marker `<!-- 3-pillars-tasks-management:installed-rule version=... sha256=... -->`. A copy you edited is saved as `<name>.bak-<timestamp>` before it is replaced; a same-named file without a marker is left untouched and reported.
- **References** into `<CLAUDE_PLUGIN_DATA>/rules-reference/`, which the rules point at.
- **Tool shims** at `<CLAUDE_PLUGIN_DATA>/bin/{trddgrep,prrdgrep,specgrep}`: a stable path for scripts, refreshed at each SessionStart.

It does nothing in a session that looks like an ai-maestro harness agent (`AIMAESTRO_AGENT`, `THIS_IS_AIMAESTRO`, `AMP_AGENT_ID` or `AID_AUTH` set), and it writes nothing when `CLAUDE_PLUGIN_DATA` is not set.

### Coexistence with ai-maestro-janitor

The janitor also installs three rules of the same names. To avoid a rewrite war, this plugin writes those three rules only when no user-scope `ai-maestro-janitor` is listed in `<config dir>/plugins/installed_plugins.json`, or every such entry is version 3.9.0 or newer. If the list is missing, unreadable or odd, or a version is not semver, the check fails closed: the three rules are not written, and you are told once per plugin version. The references are installed either way. It never touches `governance-trdd-kanban.md`, `trdd-read-whole-card.md` or `governance-trdd-kanban-full.md`.

## Uninstall

Claude Code does not clean `<config dir>/rules/` when a plugin is removed, and no hook of the plugin runs after the uninstall. So run **`/3p-uninstall-rules`** *before* `/plugin uninstall 3-pillars-tasks-management`. It removes only files carrying the plugin marker (a copy you edited is first saved as `<name>.bak-<timestamp>`).

## License

MIT, see `LICENSE`. Third-party software bundled into `dist/` or installed at run time is listed, with its license, in `NOTICE`.
