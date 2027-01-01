# trddgrep contract notes for a consumer session

State of 2026-12-07. Written by the main agent of the 3-pillars-tasks-management project for a session that orchestrates other agents through these tools. It answers three of seven questions in part; the points still untested are listed near the end. Nothing here grants authority.

## Evidence grades

- **W** — run by a worker of this project on a 601-card scratch copy of a corpus, as stated in its report. The main agent of this project read that report and the run script whole, and saw row counts and first rows of the raw output, not every raw row. The copy held an index file, but the sqlite module was missing from the plugin data folder, so the release copy answered by corpus walk. The scripted calls ran with `HOME` set to a scratch folder and `XDG_DATA_HOME` set to the real data folder; by the worker report, the release copy finds its own data folder from its install path, so that folder was the real one. The lone `--version` call and one extra `env` call on each copy ran under the real home folder.
- **M** — seen directly by the main agent of this project in its own command output.
- **L** — a run by a worker of this project, read from that run log or recorded earlier in the same session; not repeated.
- **O** — reported by the consumer session from its own runs (real home folder, plugin disabled in its project).
- **F** — a file or git object was read or compared; nothing was run.
- **U** — untested.

## Which tool is which

- The `trddgrep` in `~/.local/bin` is the ai-maestro launcher. Its last line runs `scripts/trddgrep.mjs` of the ai-maestro install recorded in `${XDG_DATA_HOME:-~/.local/share}/aimaestro/install-root`, or of a tree that holds that script beside the launcher folder. It is not the code of this plugin. (F)
- The tool of this plugin is `bin/trddgrep` inside an installed plugin version folder. The plugin cache can hold several versions side by side. (F)
- In the earlier worker run, the copy labelled launcher left only an index under `.cache/3-pillars/pillar-index/` in its scratch home, and the copy labelled release left only `.claude/3-pillars/corpora.json` there (F: the two file listings, taken by the run script before the extra calls). This is consistent with two different code bases; which path each label was given rests on the worker report.
- The setup hook of this plugin writes, for each executable of the plugin tool folder, a bash shim with a frozen path into a folder under the plugin data folder (F: comments and code of `hooks/plugin-setup/logic.ts`). The folder is `bin` (F: `setup.config.json`); whether anything puts that folder on PATH was not read.
- Which entry point a consumer should load, and in which order, is **U**.

## Version detection

- `<plugin>/bin/trddgrep --version`, as the only argument, prints `3-pillars-tasks-management 0.2.4` and exits 0 (W, O). With `--design-dir` beside it, it exits 2 (W). The launcher rejects `--version` with exit 2 in both forms (W).
- **The version string does not tell a release from the development tree.** The bundle file `bin/lib/trddgrep.mjs` of tag `v0.2.4` has the same git blob id as the one in the plugin cache, and differs from the one at the head of the working branch of this repository (F: blob ids compared). The working-branch copy also printed `0.2.4` (M: one run, under the real home folder). Commits made after the release (colour only on a terminal, warn once about the missing sqlite module, `index-verify --prune`, a built-in sqlite adapter) are dated after the release bundle (F: commit dates; behaviour not re-run).
- Inference of the author, not tested: to tell the release from the development tree, compare the hash of the bundle file, not the version string. Whether each cached release prints its own version, and a supported way to pin, are **U**.

## Machine interface (0.2.4 release bundle)

- Whole board: `--design-dir <root> --porcelain --limit 0` (add `--no-index` for a project that is not yours) with no pattern prints one row per card with five TAB fields: path, id, column, zone, title. One row per card file, on both corpora tested (W, O).
- A pattern search stops at 25 rows whatever `--limit` says and prints `… and N more (narrow the pattern)` on stderr. Do not use a search as a listing. (W, O)
- One card: `--porcelain show <id>` prints one row and exits 0. An unknown id exits 1 and prints three lines on stdout that carry colour escapes even when stdout is a file (F: 2 ESC bytes in the saved 53-byte output). Test the exit code, not the text. The fix that limits colour to a terminal is dated after this release.
- After release 0.5.0, `--porcelain` on `why`, `unblocks` and `roots` exits 2 with nothing on stdout, because they print prose. `next --porcelain` with nothing ready prints nothing on stdout, says why on stderr and exits 0, as release 0.5.0 already does (M: run 2026-12-26 on scratch corpora with no TRDD, only closed ones, only a proposal, no ready card in `--column`, and a cycle).
- `index-verify` exits 2 when the sqlite module is missing from the plugin data folder. (O)
- Writes by the release copy in corpus-walk mode (O): after `new`, `append` without `--create` and `set`, the bare board listed every card file. Later `edit`, `set title`, `new` and `append` calls were reported without exit codes; afterwards `validate` showed one known row (issue 48 of this repository). `set title` renames the card file and stages the rename, as the help text says. `append --create` was not run on the release copy.

## The launcher copy as a reader and a writer

- Its bare board ignores `--porcelain` and prints grouped text; a pattern search is capped at 25 rows there as well. (W)
- It printed colour escapes into a pipe on a no-match search (M; that the bare `trddgrep` used there was the launcher is inferred from PATH resolution in another shell) and into a file on a no-match `show` (F: 2 ESC bytes in the saved output).
- It keeps its index under `.cache/3-pillars/pillar-index/` in the home folder, and in the run it wrote no registry file and no `design/.gitignore`. (W)
- A content edit does not bump `updated:`; the same edit with the 0.2.4 release and with the working-branch copy does (M: one line of one card in a scratch corpus, 2026-12-07; O: the same on the launcher, one case). Prefer the plugin copy for `edit`, or set `updated:` by hand after it.
- `move` accepted `todo` to `complete` and `backburner` to `todo` in one call each, exit 0 (L). That the bare `trddgrep` used there was the launcher is inferred from PATH resolution. Reported as issue 50 of this repository. The `move` of this plugin, releases 0.2.4 and 0.3.0, skips columns too, and writes a line in the Approval log only when it is given a reason or an approver, when the card changes folder, or when a proposal is refused. (That a move from `todo` to `dev` with neither flag writes none: M, one card with both releases, 2026-12-24. The rest: read in the source. An earlier text here said that every move is logged, which was wrong.) After release 0.3.0 it refuses a move that skips columns and logs every move (TRDD-KU91EW63).
- From the release after 0.5.0, an option that a verb does not use is refused: exit 2, a message that names the verbs that have it, class `USAGE`, and nothing is written. Before, it was dropped and the call answered without it. The same holds for `prrdgrep` and `specgrep`, each by its own verbs. `--design-dir`, `--error-class` and `--version` go with every tool, `--no-index` with every call of `trddgrep`. The calls named in this section pass unchanged. An option of another verb is also refused where a value or a text stands; behind `--` it is a word. (F: the table `src/lib/pillar/verb-options.ts`.)
- From the release after 0.5.0, `BODY-STATE-CLAIM`, `ORDER-NPT-VIOLATED` and `DANGLING-REF` are warnings on a TRDD in `design/archived/`, which no verb may write; elsewhere they stay errors. A `Status:` or `Column:` line that tells a move between two known states (`dev → human_review`) is no claim. A move into a finished column or into `archived/` is refused while a `Status:` or `Column:` line of the text says anything but the new column (also a free wording such as `Status: implemented`, which lint already called an error), or while `superseded-by`, also the one given in the call, or `supersedes` names a TRDD that cannot be found: class `RULE`, and nothing is written. (F: `tests/lint-card-id.test.mjs`; issue 78.)

## Side effects of a read-only call (0.2.4 release bundle)

- Read another project only with `--no-index`: the board, `show`, `next`, `validate` and a search then write nothing into that project (M: scratch corpus, 0.2.4 release and working branch, 2026-12-07). Without it, the first call on a corpus creates `design/.gitignore` with the line `*_index_3ps.db*`, once. (W) The narrower question of when that line is written is tracked by card TRDD-BSEHIYW7.
- The corpus is written into a user-level registry, `~/.claude/3-pillars/corpora.json`. (W, under a scratch home folder.) The source of this repository appends a corpus only when it is new, is a corpus root, and lies outside the temporary folders; both bundles carry a function of that name (F: names only, bodies not read). The only redirect found is the `HOME` variable. Whether a way to disable it exists is **U**.

## Who writes in `design/`

- Order of the owner, 2026-12-07 (golden rules 66 and 67 of this project, step 17 of `rules/trdd-design-tasks.md`): only the main agent of a project writes in its `design/` folder and subfolders, whatever its model. Subagents implement and report; they never write cards, specs or the PRRD.
- The only exception is a mod automation, or a harness automation or functionality, invoked by the main agent, or, in a harness with a registered guarantor server, by an entitled agent such as MANAGER, CHIEF-OF-STAFF or ORCHESTRATOR; never one that a subagent activates intentionally. The owner also allows the mods that save requirement drafts and handoffs (golden rule 75), background agents that a mod spawns (golden rule 78), and janitor background agents that a mod or a cron fire spawns to run a chore or maintenance (golden rule 77). A janitor agent invoked from a skill or a command is a subagent and may not write there. A 3-pillars lint finding is fixed by the main agent or becomes a janitor ticket the main agent opens; a project change, decision or code bug is a TRDD instead (golden rules 79 and 80).
- Design work can still be delegated: a subagent saves drafts or mockups in `design_dev/` and reports the path. The main agent evaluates them, and only it, or the automation above, moves them into `design/` (golden rules 69 to 71). `design_dev/`, like every `*_dev/` folder, is gitignored and never pushed. Golden rules 73 and 74 foresee mods that let an entitled remote agent reach it once a guarantor confirms its identity; none exists, so the reading limits below hold.
- Since release 0.5.0 the mod `design-guard` refuses such a write of a subagent; it is on by default. What it does not see is in the README.

## Identity and authority

- The guarantor contract is a draft, `design/specs/3p-guarantor-contract-v1.md`. Nothing may be built on it before the owner approves it, and seven questions are open for the owner (its section 11). So no guarantor server counts as registered today, and the exception for entitled agents cannot apply yet. (F)
- Until then, read the order strictly: a session that manages several projects asks the main agent of each project to write that project's cards, and writes only its own. (Reading of the main agent of this project.)
- `--author`, `--assignee`, `--approver` and `--authority` are text that the caller types. The help names one check: `main-agent@X` must match the project. They prove no identity. Outside a harness use `main-agent@<own project id>` and leave `--authority` at its default, `none`: `new` refuses any other value from a `main-agent@` author, which holds no title. A false `mandated-by` is lowered with `set <id> mandated-by <lower title> --approver <who> --reason <why>`, but not on an archived TRDD, which nothing changes. (F)

## Many projects

- One call addresses one corpus, chosen by `--design-dir`. `trddgrep` lists no cards across projects; `kanbangrep --all` does. The registry file only records the corpora seen. (F)
- `kanbangrep` (since release 0.5.0) only reads. Without an option it lists the project of the folder, with `--all` every project that the tools have seen on this machine; `--format` gives json, ndjson, xml, html, md or tsv with every field. A folder or a header that could not be read makes the exit code 3, a partial answer. (F: `kanbangrep --help`.)

From the release after 0.5.0 on, the four tools and the kanban page refuse the design folder of an agent group (`~/.claude/cross-projects-coordination/<GROUP>/design/`) by every path to it that is known here, and a project that leads into one by a link. Not covered: the folder of a group in the home folder of another account (TRDD-69AUVOPW), a hard link to one of its files, and a program that opens the files without these tools.

## Column order

- The `plan` column needs a plan file, and no rule says where. Undecided; meanwhile put it in `design/specs/proposals/` and name it on the card.
- After release 0.2.4, `move` into `failed` writes `pre-fail-column` when there is a lifecycle column to record: nothing is written from `superseded` or `cancelled`, or from a `blocked` card with no usable record. `blocked` and `failed` hand that column to each other. Entering `blocked` from any other column rewrites `pre-block-column` with the last lifecycle column held, or `backburner` when there is none, `superseded` and `cancelled` included. `move` and `lint` ignore a record naming `blocked`, `failed`, `superseded` or `cancelled`.
- After release 0.2.4, `new --column` with any column past `proposal`, `planned` or `backburner` (`live_auditing` excepted for an audit card) is refused unless `--allow-skip --reason <why>` is given, so `new --column todo` needs both.
- After release 0.2.4, `new`, `set title` and `edit` refuse a title that the header would not read back as the same text, such as `123`, `true` or a date (`edit` accepts a quoted one), and `fix` quotes such a title when it takes it from the heading. `edit` also refuses to change `trdd-id`, and on a card outside the archive it refuses to remove the line starting `title:` or the title itself, and requires a changed title to be written on such a line. On archived cards `edit` keeps only its older body correction rule.

- After release 0.3.0, `move` and `archive --as` refuse a move that skips a column, exit 2, and name the skipped columns; `--allow-skip` with `--reason <why>` lets it through and the Approval log says what was skipped. A script that jumps, for example from `todo` to `complete`, must walk the columns or pass both. With an earlier release an orchestrator must walk the columns itself. The order of all 22 columns is in `rules/universal-kanban.md`; the meanings of the five 3.0.0 additions are in `rules/references/universal-kanban-3p300-columns.md`. The table of legal transitions, as JSON, is in `rules/references/trdd-design-tasks-full.md` under "Transitioning a TRDD between columns". It does not say who may move; that belongs to the multi-agent overlay.

## Refusals by class

After release 0.4.0, a caller that passes `--error-class`, or sets `THREEP_ERROR_CLASS=1`, gets one more line on stderr after a refusal, the last one: `error-class: <CLASS>`. It is the same in trddgrep, prrdgrep and specgrep. The messages, stdout and the exit codes do not change, and without the option nothing does.

| Class | What happened | What to do |
|---|---|---|
| `USAGE` | The command line is wrong. | Correct the command. The help of the verb shows its form. |
| `AUTHOR` | There is no usable author, approver or assignee, or the text is no identity. | Pass `--author` or `--approver` with an identity of this project. `trddgrep env` names the one used by default. |
| `NOT-FOUND` | No such TRDD, rule, clause, section, box or corpus. | Check the id, or the folder in `--design-dir`. |
| `RULE` | The command is right and a rule refuses it. | Read the message. The same command is refused again. |
| `STALE` | The file changed since it was read. | Read it again and repeat. |
| `FAILED` | The tool could not do its work. | Report the message. |
| `PARTIAL` | Exit 3: the answer is there, but a document could not be read. | Use the answer, and repair the documents that stderr names. |

Exit 1 without a class is an answer: a search without a hit, or a check with findings. Exit 2 without a class means that the tool did not start, for example because no supported Node was found.

## Which copy writes cards

Interim ruling of the main agent of this project, 2026-12-07: write with the plugin copy, by absolute path: `~/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.2.4/bin/trddgrep`. The path pins the release. It bumps `updated:`, and it logs a move that has a reason or an approver, so give a reason; the launcher did neither in the cases seen. Enabling the plugin is not needed to run that file. Whichever copy writes:

- after a write that changes what the card asserts, read `updated:` back and set it when it did not change; a format-only repair must not bump it (rule `trdd-design-tasks.md`, step 7);
- move a card through the columns in the order of `rules/universal-kanban.md`, with the exceptions both rule files name: `design_human_review` is skipped when `min-approval-requirement: none`, the branch after `complete` follows `release-via:`, and `blocked`, `failed`, `superseded` and `cancelled` may be entered from any column;
- expect the release copy to create `design/.gitignore` and to add the corpus to the user registry on first use. A comment by an earlier agent of this project on issue 37 says that file is meant to be committed.

## Requests received from the consumer session

- A compare-and-set form of `set` and of `move`: change the field only if its current value is the expected one, else exit non-zero and write nothing. For every field but `column`, `edit <id> --at-line N --expect '<whole line>' --replace '<whole line>'` already does it: a wrong `--expect` exits 2 and writes nothing (M, 0.2.4 release). Never `edit` the `column:` line: that is half a move. For `move`, `--expect-column C` does it since the release after 0.4.0 (TRDD-TP2D0KV5): the column is compared under the lock of the TRDD, and a TRDD that stands elsewhere is refused with class STALE, exit 2, nothing written.

## Still untested

1. Entry points to load, their order and paths. Answered on 2026-12-26: the shim folder under the plugin data folder (`~/.claude/plugins/data/<plugin>-<marketplace>/bin/`) is the stable entry point, and from the release after 0.4.0 on a bare `trddgrep` in a session with the plugin runs it, except in a session of the AI Maestro harness. The questions had been whether the shim folder under the plugin data folder is the supported stable entry point, and what its path is; and which copy a bare `trddgrep` resolves to once this plugin is enabled in a project.
2. Addressing many projects and scope roots; the registry.
3. Identity and the `--author`, `--authority` and `--approver` flags outside the ai-maestro harness.
4. What both plugins need in order to stay consistent.
5. Behaviour of the release copy when its index is available.
6. `append --create` on the release copy.

## Reading limits for this repository

A consumer session does not read these paths of this repository: `reports_dev/`; `.claude/local/`; any `*_dev/` folder; `.env*` files; `.claude/settings.local.json`; `.janitor/`; `.trashcan/`.
