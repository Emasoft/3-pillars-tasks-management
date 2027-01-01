# 3-pillars-tasks-management

<!--BADGES-START-->
![version](https://img.shields.io/badge/version-0.3.0-blue)
<!--BADGES-END-->

A Claude Code plugin with the offline tools of the 3-pillars design system. A project keeps its tasks, rules and specs as plain Markdown files in `design/`: TRDD cards, one PRRD rules file, and specs. The TRDDs are the kanban: a card's column is its `column:` field, and every board, page or export is only a view of the files. No server is needed.

| Pillar | File | Tool |
|---|---|---|
| TRDD (task card) | `design/tasks/*.md`, `design/proposals/*.md` | `trddgrep` |
| PRRD (project rules, golden and silver) | `design/requirements/PRRD.md` | `prrdgrep` |
| Specs | `design/specs/`, subfolders included | `specgrep` |
| The kanban of one project or of all, read from the TRDDs | the TRDD files | `kanbangrep` |

## Installation

```text
/plugin marketplace add Emasoft/emasoft-plugins
/plugin install 3-pillars-tasks-management@emasoft-plugins
```

User scope is recommended: the tools and rules help in every project.

## Requirements

- Node 22.16 to 26. The index uses the built-in `node:sqlite`, so nothing is installed from npm; a Node 22 older than 22.16 runs the tools from the corpus walk, with no index.
- `bash`.
- macOS or Linux.

## Usage

```bash
trddgrep                                  # the board
trddgrep next                             # what is workable now
trddgrep show <id>                        # one card; cat <id> prints its whole file
trddgrep new --title "Fix login" --task-type bugfix   # written as main-agent@<project>; --author names another
trddgrep new --local --title "Edit my local config" --task-type infra   # a LOCAL card: *_localscope.md, gitignored
trddgrep move <id> testing                # change a card's column; one that skips columns is refused
trddgrep set <id> depends-on "[TRDD-<id>]" # what has to be completed first; blocked-by and the column follow
trddgrep --key-phrase frontend-testing    # the cards filed under exactly that phrase
prrdgrep add silver "Run lint before commit"   # CREATE a rule (next number, version .1)
prrdgrep edit S2.1 --expect "old" --replace "new"   # MODIFY one existing rule (bumps its version)
kanbangrep --all --column dev,testing     # the cards of every project of this machine in these columns
kanbangrep --format html > board.html     # also json, ndjson, xml, md, tsv; it reads the cards and never writes one
trddgrep help                             # also: prrdgrep help, specgrep help, kanbangrep help
```

A card is PROJECT scope (tracked) by default. `trddgrep new --local ...` mints a LOCAL card: its name ends in `_localscope.md` and git ignores it.
`prrdgrep add` and `prrdgrep edit` are distinct: add creates a new rule and never modifies one, edit modifies an existing rule by number and never creates one. Rule numbers are never reused once the PRRD carries the `highest-rule-number:` frontmatter line: it keeps the highest number ever declared, add numbers past it, edit raises it when it removes a rule, and the guard refuses lowering or dropping it. `prrdgrep init --upgrade` adds the line to an older PRRD; without it a deleted top rule can be reissued.

Moves into `design/archived/`, to `refused`, or from a proposal to `planned` record an approver.
With no `--approver`, those moves use `main-agent@<project-id>` with the `project-id:` of the PRRD, or with the name of the
project folder when the PRRD declares none. `trddgrep env` names it, and an invented `main-agent@` name is refused.
Pass `--approver` where the folder name gives no such name. The recorded identity is self-declared; it does not
authenticate the caller.

Exit codes: 0 ok, 1 no match or findings, 2 could not run, 3 partial answer. Run `<tool> --version` to check which copy runs.

Another program on the machine may install tools with the same names, for example in `~/.local/bin`. Such a copy is not this plugin's: `edit` there may leave `updated:` as it was, `--version` is refused, and `--porcelain` on the board is ignored. In a Claude Code session with this plugin a bare name runs this plugin's tool (see `path` in What a session start installs); in a session that a harness marks with `AIM_AGENT_NAME` its own launcher answers. Everywhere else, in a terminal, a script or CI, call the plugin's copy by its path, `~/.claude/plugins/data/3-pillars-tasks-management-<marketplace>/bin/trddgrep`. It stays the same after an update. `trddgrep env` prints `binary=`, the copy that runs, and `shadowed-by=` when another one comes first on `PATH`.
For a program that calls a tool, `--error-class` (or `THREEP_ERROR_CLASS=1`) adds one last line to stderr after a refusal,
`error-class: <CLASS>`: `USAGE`, `AUTHOR`, `NOT-FOUND`, `RULE`, `STALE`, `FAILED` or `PARTIAL`.
[The notes for consumers](docs/trddgrep-contract-notes-for-consumers.md#refusals-by-class) say what to do on each.
[The header guard](docs/header-guard.md) says which fields of a TRDD no plain write changes, and how a damaged header is repaired.

If `command -v prrdgrep` selects a different installation, use the full path to the
3-pillars shim in the plugin data folder's `bin/`. If that shim is unavailable, use
`bin/prrdgrep` from the 3-pillars plugin directory for rule lookups. The 3-pillars
CLI accepts `show 36` for the current version of rule 36; an older launcher may not.

`project_scope_index_3ps.db` in the `design/` folder of a project is an index of the cards that the tools make and keep up to date: a cache that may be deleted, and the tools build it again when they need it (a bare `trddgrep` does). Git ignores it by itself: before they build it, the tools add the line `*_index_3ps.db*` to `design/.gitignore` and ask Git whether the file is ignored; when Git does not ignore it, or it is tracked, they read the cards without an index.

## The kanban of all projects

`kanbangrep` answers questions about many cards at once and exports the kanban. It holds no information of its own: each call reads the TRDD files with the reader of `trddgrep`, prints what they say at that moment, and ends.

- Without an option it reads the project of the current folder, with `--all` every project that the tools have seen on this machine, with `--design-dir` the folders you name.
- `--column`, `--zone`, `--project`, `--assignee` and a search pattern narrow the answer. `--counts` prints how many cards each column holds.
- `--format` is `text`, `json`, `ndjson`, `xml`, `html`, `md` or `tsv`. The first line of the `tsv` and the fields of the others have the names of the card's own header fields.
- A card whose header cannot be read is in every answer, with the reason, and the exit code is then 3.

For a view that follows the cards while they move, use the realtime kanban page.

## When the header of a card is damaged

A merge or a hand edit can damage the header, the part between the two `---` lines. Until it is repaired, `trddgrep` leaves such a card off its board and refuses every other write to it; the realtime kanban page shows it under "No column", with the reason on the card. `trddgrep lint` names it, and the message says how to repair it:

- **Something stands above the first `---`**, or **a stray `---` stands above other fields**: `trddgrep edit` takes that line away; the message gives the command.
- **The opening `---` is missing or mistyped**: put it by hand right above the first field, as line 1.
- **The closing `---` is missing**: add it by hand, right below the last field. No command does this, because nothing in the file can confirm where the header ends.
- On a finished card `edit` can repair at most one broken line, and on an archived one nothing. The message says when it has to be done by hand.

Two forms count as damage too: a comment in the header with a blank line over it, and a line between the header and the first heading that looks like a field, such as `status: ...`. Not every damage is recognised: a missing closing `---` is seen by a heading at the start of a line, with a blank line over it, above the next `---`.

## Realtime kanban page

`/3-pillars-tasks-management:show-realtime-kanban` opens one HTML page in the browser with the cards of every running Claude Code session on this machine, in all the projects they work on. When a card changes column, it glides to its new place on the page at once.

- The page never changes a card. Its controls only choose what you see.
- The project names on top are switches: a name with a border is shown, a name without one is hidden. "All" shows every project; when every project is shown, it hides them all.
- Each card carries a LOCAL SCOPE, PROJECT SCOPE or GLOBAL SCOPE label and the dates of its creation and last update. A card that was changed, added or moved has a pulsing halo for an hour: large, bright and cyan at first, then smaller, dimmer, calmer and more purple the longer ago it was.
- The Blocked column is red. A blocked card names its oldest blocker that is still open. Click cards to select them: the blockers of every selected blocked card turn red, among the cards shown, until you click again. Escape deselects all.
- A blocker can be a whole project, named in `depends-on` by its project id. All cards of that project then turn red.
- The eye button opens the whole card: all its header fields, then the formatted text. If the file changes while it is open, the new words glow.
- All text can be selected and copied, and a tooltip explains each element.
- No size limit: the browser's own scrollbars reach every column and every card.
- Only running sessions count. When the last session of a project closes, its cards leave the page. A project without a `design/` folder is not shown. The global cards belong to no session and are always there, under the name Global.
- Everything stays on this machine. A small helper on `127.0.0.1` watches the card folders and feeds the page. Only the skill starts it, and it stops 10 minutes after the page is closed.
- There is one helper and one page on the whole machine, however many sessions run the skill, also at the same moment and with different `CLAUDE_CONFIG_DIR`. While the page is open, the skill starts nothing and opens nothing. If the helper is killed, the next call brings the open page back instead of opening a second one.
- A program can show the page itself: `realtime-kanban --json` prints one line of JSON with the address, and `realtime-kanban --stop --json --id <id>` ends the helper once that page is closed. The Herdr mod `kanban-view` does so: a button there shows the page over the whole window, and its exit button ends page and helper.

## Mods

- `switches`: the `/pillars-switches` pane and a tool to turn each mod function on or off.
- `debug-log`: masks the mods' error lines and, when its switch is on, writes them to a file in the plugin data folder.
- `requirements-drafts`: saves a message you sent as a draft in `design/requirements-drafts/`, from a button under it, `/requirements-drafts-save`, or a picker opened by `/requirements-drafts-pick`. `/requirements-drafts` turns them on or off.
- `requirements-drafts` skills: `mods-requirements-drafts-list`, `mods-requirements-drafts-search`.
- `handoffs`: saves a handoff file in `design/handoffs/` before each compaction of the main session.
- `permission-mode`: a `set_mode` tool that switches the permission mode, limited to the modes in the plugin option `allowedModes` (default: all but `bypassPermissions`).
- `plugin-setup`: what a session start installs, below.
- `kanban-live`: tells the helper of the realtime kanban page that this session runs, and in which folder. It sends nothing while no helper is running. Switched off in `/pillars-switches`, it takes the session off the page.
- `design-guard`: refuses a subagent (a fork too) that writes in a design folder, or in the files that would switch the guard off. Only the main agent writes there, and an agent a mod starts while no subagent runs; a subagent saves in `design_dev/` and reports the path. On by default; a subagent cannot switch it off. It reads the text of a command and does not run it, so it is a guard and not a sandbox (`hooks/design-guard/logic.ts` lists what gets past it). Some writes still pass, for example to a path that a wildcard completes, or by a program that takes its orders from another file; `design-guard.change-check` below then names the files that changed. A shell file that the command loads or runs is read with it, up to 16 KiB; with a longer one, or one whose writes cannot be placed, a command that also names a design folder is refused, so read in one command and write in another. The text of a report that `cat` or `tee` only writes into a file may name cards. A guard that is not loaded protects nothing: while the plugin is off, its module fails to load, or Claude Code skips a hook that failed, a subagent's write goes through.
- `design-guard.tool-hint`: when a call of the main agent or of a subagent only reads or searches a design folder by hand (Read, a Bash command such as `grep` or `cat`, and Grep or Glob where Claude Code has them), its result gets one line for the model that names the tool that answers it, by the path the rules give: `prrdgrep` for rules, `specgrep` for specs, `trddgrep` for tasks. Once per zone in each agent's context, and never for a call that runs one of the tools; the call and its result stay as they were. On by default, a switch in `/pillars-switches`.
- `design-guard.change-check`: when a subagent run ends, compares the design folders with their state at its start (names, sizes and times, never content) and tells the main agent in one line which files changed while it ran, without saying who changed them, since the main agent works at the same time. Quiet when nothing changed. On by default; only the person and the main agent may switch it.

`kanban-assign` and `requirements-converter` are in the source tree but are not listed in `hooks/index.ts`.

## What a session start installs

The `plugin-setup` mod does this at each session start. In an interactive session it runs after the session has started, so the prompt never waits for it. A session that is not interactive (`claude -p`, the SDK) waits for it before the first model request, as the SessionStart scripts of earlier versions made it wait, because such a session ends with its turn and would cut the setup short. Each item is a switch in `/pillars-switches`.

- A check of the tool bundles in `bin/lib`, which runs nothing: the plugin ships them built, and users never compile. A bundle that is missing or empty is named, with the way to get it back: uninstall the plugin with `claude plugin uninstall 3-pillars-tasks-management --scope <scope> --keep-data`, then install it again with `claude plugin install 3-pillars-tasks-management --scope <scope>`, in the scope it is installed in (`claude plugin list` shows it). An update brings nothing back at the same version. After a change of `src/`, `/3-pillars-tasks-management:rebuild-binaries` rebuilds them.
- Shims for `trddgrep`, `prrdgrep`, `specgrep`, `kanbangrep` and `realtime-kanban` in the plugin data folder `bin/`, whose path stays the same after an update.
- The shims follow the newest version of the plugin that has started a session: a session of an older version, or of the same version from another folder, leaves them on the copy that wrote them as long as that copy's folder exists. Who installs an older version on purpose keeps the newer tools under the shim path until Claude Code removes the newer version's folder.
- `path`: that `bin/` folder at the front of `PATH` for the session (a shell profile may still put folders before it), so that a bare `trddgrep`, `prrdgrep`, `specgrep` or `kanbangrep` in a Bash call runs the tools of this plugin and not another copy on the machine. It does nothing on Windows, when a tool has no shim of this copy there, or in a session that a harness marks with `AIM_AGENT_NAME` (set and not empty), whose own launcher keeps answering there.
- Three rules in the `rules/` folder of your Claude config dir: `prrd-design-rules.md`, `trdd-design-tasks.md`, `universal-kanban.md`, and the reference files they point at, in the plugin data folder.

## Uninstall

Run `/3p-uninstall-rules` first, then `/plugin uninstall 3-pillars-tasks-management`. The uninstall does not remove the installed rules by itself.

## License

MIT. See `LICENSE`; bundled third-party software is listed in `NOTICE`.
