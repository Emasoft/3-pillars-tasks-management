# TRDD: Task Requirement Design Documents (v2)

> **Left-over check.** If the directory `{{3P_DATA_DIR}}` does not exist, this file may be left over from an uninstalled 3-pillars-tasks-management plugin (Claude Code does not clean `~/.claude/rules/` on uninstall), and its reference pointers and tools may be gone. Tell the user, who may delete THIS rule file only, never a `design/` corpus or any memory store. The rule stays in force.
>
> **Layering note.** This is the UNIVERSAL BASE (IND) of the 3-pillars design system — it
> assumes nothing beyond a git repo and one Claude, who performs every duty named here with
> the USER as sole approver. In a registered ai-maestro agent workdir the server-installed
> overlay `aimaestro-trdd-approval.md` EXPANDS this base with multi-agent transition
> authority, approval tiers and title-based routing; it never restates this base.

**Rule:** the TRDD is the unit of work of a project. USER, 2026-11-18:
"everything is inside a TRDD and a TRDD can be anything." Every piece of work — an order of the
user, a feature, a fix, a plan, a decision, a question that waits for an answer, an idea, an
audit, an issue met while working (step 16) — is a **TRDD** before work on it starts: one `.md`
file under `design/`, with a grep-first YAML frontmatter carrying the structured
state and a body carrying the prose. It moves through the kanban columns as the stages of its
development. Nothing about the development of the project lives only in a chat, a todo list, a
scratch file, a report, a memory note or a commit message. A TRDD is **PROJECT-**, **LOCAL-**,
or **USER-scoped** — see step 1 for the roots and their git status.

> **FULL REFERENCE (read on demand — do NOT paste it here):**
> `{{3P_DATA_DIR}}/rules-reference/trdd-design-tasks-full.md`
> Holds the id/timestamp recipe, full frontmatter schema, column-transition matrix, folder
> lifecycle, grep cheat-sheet, v1→v2 migration, and rationale. Everything below is normative
> on its own; the reference only expands it.

## The normative core

1. **Location — a TRDD is PROJECT-, LOCAL-, or USER-scoped, and its SCOPE IS ITS PATH OR ITS `_localscope.md` NAME.**

   | scope | root | git |
   |---|---|---|
   | `project` (default) | `<project-root>/design/` | tracked + pushed |
   | `local` | `<project-root>/.claude/local/design/` | gitignored, never committed |
   | `user` | the first match: (a) `PILLARS_USER_DESIGN_DIR` when non-empty, even if that directory is absent; (b) `~/.claude/3-pillars/design/`. Other tools (the ai-maestro-janitor detectors, an older trddgrep on PATH) may resolve USER differently until they converge. | host-only, never pushed |
   | `user`, of an agent group | `~/.claude/cross-projects-coordination/<GROUP>/design/`, where `<GROUP>` is the name the MANAGER of an AI Maestro server registered. **Only the members of that group read or write it, and only inside the AI Maestro harness.** Outside it there are no groups: never create, open, list or search such a folder, with any tool. The 3-pillars tools refuse it, because nothing can vouch for a member yet. | the group's own repository |

   All three share the SAME three lifecycle folders (`proposals/ tasks/ archived/`; no `refused/` folder, refused is a `column:`),
   plus `requirements/`, `specs/` and `handoffs/` (no lifecycle of their own). Every handoff of a session is saved in `handoffs/` (USER, 2026-11-18: "All handoffs must go there."); in a PROJECT design root the board, a search, lint, validate and show never read a file there as a TRDD. PROJECT `design/` MUST NOT be
   gitignored; LOCAL/USER need no entry. LOCAL moved in-tree 2026-09 (TRDD-WY198OIP,
   ai-maestro#163) — migration history: the reference.

   **Scope routing.** Ask: *true and useful for a contributor on a DIFFERENT machine?* No →
   LOCAL (a `$HOME` path, hostname, credential, install state). One project → PROJECT.
   Fleet-wide or owned by none → USER. UNSURE → LOCAL. May SPLIT, cross-linked. `scope:` may
   appear (absent = `project`) but the path or the file name decides, not the field.
   A TRDD is LOCAL when it lies in a LOCAL root OR its file name ends in `_localscope.md`
   (USER, 2026-11-28); every LOCAL TRDD name ends in it. `{{3P_BIN_DIR}}/trddgrep new --local` mints
   a LOCAL TRDD into a project `design/`. `**/design/**/*_localscope.md` is gitignored: `{{3P_BIN_DIR}}/prrdgrep init`
   and `new --local` add that line to the git-root `.gitignore`. An ignore rule cannot untrack
   a TRDD that is already committed.

2. **Filename.** `TRDD-<YYYYMMDD_HHMMSS±HHMM>-<id8>-<slug>.md`. A LOCAL TRDD ends in
   `_localscope.md`: `TRDD-<stamp>-<id8>-<slug>_localscope.md`. `<id8>` is an **8-char
   UPPERCASE base36** id (`A-Z0-9`) — this IS the canonical id (no UUID), unique across
   **every scope root that exists**. Test for a taken id with `find … -iname … | grep -q .`
   — **never** `ls <glob>`, and **`-iname`, never `-name`** (load-bearing; why: the reference).
   No command reads a `TRDD-*.md` file with another form of name; lint reports it (`FILENAME-MALFORMED`).
3. **Reference a TRDD as `TRDD-<id8>`** (or `#<id8>` casually). Lookups are
   case-insensitive; the id is always WRITTEN uppercase. Put it in the commit subject of
   every commit that implements it, and in whatever the session uses to track work in flight.
   **A LOCAL TRDD may cite a PROJECT TRDD** (`parent-trdd`, `depends-on`, `npt`, `eht`).
   **A PROJECT TRDD MUST NOT cite a LOCAL one** — a dangling reference for every other
   contributor. Lint reports it as PROJECT-CITES-LOCAL when both are in the same corpus.
4. **Frontmatter is grep-first.** One field per line. Lists are flow-style `[a, b, c]`.
   Enums are bare kebab-case. Titles contain no colons. Dates are ISO 8601 with the local
   offset (`%Y-%m-%dT%H:%M:%S%z`). No trailing whitespace or comments on data lines.
5. **Minimal frontmatter** (a trivial TRDD needs only these; add any other field of the
   schema when it applies). **The schema is CLOSED:** the header holds only the fields that the full
   reference lists, and only the USER adds, changes or removes one. `trddgrep` refuses any other
   name and lint reports it (`FIELD-UNKNOWN`). What has no field goes in the text of the TRDD.
   `{{3P_BIN_DIR}}/trddgrep set <id> <field> --unset` takes a field away; it refuses a field that every TRDD has,
   a record of a decision, and a list of links, which is emptied with `"[]"`:

   ```yaml
   ---
   trdd-id: M7BZ4X1Q
   title: <one line, no colons>
   column: backburner
   created: 2026-06-02T11:53:00+0200
   updated: 2026-06-02T11:53:00+0200
   current-owner: <session>
   task-type: feature        # feature|bugfix|refactor|docs|infra|security|artifact|spike|audit
   ---
   ```

6. **`column:` is the state machine.** Use it for pipeline state; never infer a missing `column:`
   from `status:`. For TRDDs, `status:` records the lifecycle folder: `proposed` in
   `design/proposals/`, `tasked` in `design/tasks/`, and `archived` in `design/archived/`.
   A refused proposal stays in `design/proposals/`, so `column: refused` and `status: proposed`
   agree. `{{3P_BIN_DIR}}/trddgrep move <id> refused` fills in the folder status if absent. A refused
   proposal is proposed again (`move <id> proposal`) before it can be approved. This mapping does not
   apply to a spec's `status: normative`. The 22-column vocabulary lives in `universal-kanban.md`;
   terminal branch follows `release-via: publish|deploy|none`; `blocked` follows step 18.
7. **BUMP `updated:` on every edit that CHANGES WHAT THE TRDD ASSERTS** — not just column
   changes. A MECHANICAL repair (format/syntax only, no fact change) must NOT bump it. Why:
   the reference.
8. **`implementation-commits:`** accumulates the SHAs that landed this TRDD's code — the
   backtracking field: how a bug found later is traced to the TRDD that introduced it.
9. **NPT vs EHT.** `npt:` = Necessary Prerequisite Tasks (finish BEFORE `dev`). `eht:` =
   Effects Handling Tasks (parent **cannot reach `complete`** until every EHT is terminal).
   **Derived TRDDs are MANDATORY, depth-1**: empty `npt:`/`eht:`, never a `parent-trdd:`.
   `derived-trdds:` lists the TRDDs that were created to bridge or cover the holes that this one
   would open: create every TRDD that is needed for it to work without breaking the program and
   without leaving a vulnerability or a hole in the design.
   `{{3P_BIN_DIR}}/trddgrep new --parent <id> --derived npt|eht …` creates one and lists it in its
   parent. Full semantics: the reference.
10. **STATE head block — MANDATORY once a TRDD spans more than one session.** Right after the
    title (append-only growth otherwise surfaces stale facts as current) add:
    `## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — <date>`.
    Single source of truth, kept current on every edit, and it WINS on disagreement with the
    frontmatter. Full contents (NEXT ACTION, gotchas, SUPERSEDED list): the reference.
11. **Reports are evidence; decisions become TRDDs.** A report (audit, benchmark) presents DATA
    and lives in `reports/` (git-tracked, succinct, with secrets redacted before it is committed — no command that redacts report files ships with this plugin; raw or private material goes to gitignored `reports_dev/`). The moment it leads to a DECISION, that decision goes
    into a TRDD — a new one, or an existing TRDD's STATE block.
12. **Terminal columns are frozen — AFTER the transition that made them terminal.** No body
    edits on `complete`/`completed`/`cancelled`/`superseded`/`published`/`live`, nor on any TRDD
    in `design/archived/` (an archived `failed` TRDD is definitive; a `failed` TRDD in
    `design/tasks/` stays open for retry); new work = new TRDD. **An archived TRDD is never changed**
    (USER, 2026-09-24): not its header, not `updated:`, not its Approval log; the one exception that
    reaches it is the false line at the end of this step. On a finished TRDD that is not archived yet,
    only `updated:` (and, when superseding, `superseded-by:`) may change. Narrow exceptions: the
    closing edit itself; `## Approval log` (append-only, EXEMPT until the TRDD is archived); every
    terminal column archives AS ITSELF, no rename on the way in (archived as a matter of routine:
    `complete|completed|cancelled|superseded|published|live`; absent `release-via:` defaults
    to `none`; any other TRDD only by a decision to give it up, with `{{3P_BIN_DIR}}/trddgrep archive <id>`,
    and for good); and a FALSELY, MACHINE-VERIFIABLY contradicting body line MAY be removed. Why
    so narrow + worked example: the reference.
13. **One atomic task per TRDD.** If you catch yourself writing "and also do X", X is an
    NPT, an EHT, or its own TRDD.
14. **One kanban board, `scope` as a badge — not a second board.** Columns and transitions
    are identical; tools scan every scope root by default.
15. **A LOCAL TRDD needs no approval** — a chore on the user's own machine, no MANAGER for it.
    Sole exception: **destructive or irreversible** work (credential rotation, store deletion,
    history purge) needs **USER** approval, waiting in local `proposals/`.
16. **Every issue met while working becomes a TRDD, in the turn it is met.** USER, 2026-11-18:
    "all issues you encounter must be converted into TRDDs to be solved." An issue is anything
    met during the work that is wrong, fails, is flaky, is unexplained, breaks a rule, is
    accepted as a risk or is left open: a defect, a failed check, a tool that misbehaves, an
    open question, a review finding that is accepted and that the same change does not fix.
    Mint its TRDD at once, name the id in the reply, then go on. A line in the TRDD in work, a
    chat sentence, a report, a commit message, a memory note or a `TODO:` comment is NOT a
    substitute: none of them is on the board, so none can be pulled and solved. Not an issue:
    a mistake of the change being written, fixed before that change is committed. The same
    issue as an OPEN TRDD (verified, not guessed from a title): append the evidence there; a
    terminal TRDD is frozen, so mint a new TRDD that cites it. An issue caused by the TRDD in
    work is its derived TRDD (step 9: in its `eht:`; when the TRDD in work is itself derived,
    in the parent's `eht:` and in its own `depends-on:`); one that stops the work goes in its
    `depends-on:`; any other stands alone. The TRDD enters like every TRDD (`backburner`,
    scope by step 1). The cases (fixed on the spot, another project's issue): the reference.
    Exception (USER, 2026-12-07): "all the issues that a main agent found must be converted into
    TRDD (unless they are related to the janitor or to the repo maintainance, in which case just
    opening a janitor tiket would be enough)." Where the ai-maestro-janitor plugin is installed, a
    janitor ticket the main agent opens stands for the TRDD of such an issue.
17. **Only the main agent writes in a `design/` folder, whatever its model.** USER, 2026-12-07:
    "no subagent must write in the design folder. ever. the subagents implements only and do not
    write design or tasks." This covers every file in every subfolder and every scope (TRDDs, the
    PRRD, specs, handoffs), and every way of writing: a file tool, a shell command, or a write verb
    of `trddgrep`, `prrdgrep` or `specgrep`. A subagent reads the TRDD it was given, implements,
    and reports what it found, including any issue (step 16) and any fact the TRDD should record;
    the main agent mints, edits, moves and ticks. The main agent never delegates such a write, and
    says so in the prompt of every subagent. Exception (USER, 2026-12-07): a mod automation, or a
    harness automation or functionality, "invoked by the main agent (or in the case of the agent
    being acting inside an harnesses with a registered guarantoor server, invoked by an entitled
    agent like MANAGER or CHIEF-OF-STAFF or ORCHESTRATOR), never activated intentionally by
    subagents." A subagent that the main agent starts is not automation, and neither is a janitor
    agent invoked from a skill or a command: the main agent makes those changes itself.
    Design work can still be delegated (USER, 2026-12-07): "A subagent can still save the proposal
    files or mockups into the design_dev folder, and notify the main agent of the path." The main
    agent reads and evaluates those files, alone decides whether they are correct and follow its
    instructions, and is "the only one that can move those files into the design folder", apart
    from the automation of the exception above, as when an entitled external agent that got the path
    of a file in `design_dev/` examines it and decides whether to have a mod move it. A mod lets a
    remote agent list and open the local folders of a project only when it is entitled and the
    guarantor confirms its identity, and never a file that may hold secrets. `design/` is
    git-tracked and project scoped; `design_dev/`, like every `*_dev/` folder, is gitignored, local
    scoped and never pushed. The mods that save requirement drafts and handoffs may write in
    `design/`; "a subagent must never be the one invoking explicitly the mods" (USER, 2026-12-07).
    Background agents that a mod spawns, and janitor background agents that a mod or a cron fire
    spawns to run a chore or maintenance, count
    as automation and may write in `design/` (USER, 2026-12-07). Every issue a 3-pillars linter
    finds is fixed by the main agent itself or, where the ai-maestro-janitor plugin is installed,
    becomes a janitor ticket that the main agent opens and a janitor background agent works; a ticket
    asks only for a chore or a fix of
    janitor or repository configuration, and a change or decision about the project, or a bug in its
    code, is a TRDD instead (USER, 2026-12-07).

18. **`depends-on:` is the true list of what a TRDD depends on; `blocked-by:` is the part of it
    that is not completed yet.** The task itself decides what it depends on, as the text describes
    it; the field only records it. Name each explicitly: `TRDD-<id>`, `<project-id>:TRDD-<id>`, or
    `<project-id>` for a whole project. Never a command or a search pattern. An issue or a decision
    of a person that has no TRDD gets one first. Every entry of `blocked-by:` is in `depends-on:`;
    the opposite is not true. The tool computes `blocked-by:` and nobody writes it. A TRDD stands in
    `blocked` exactly while something it depends on is not completed, and returns to its former
    column by itself when nothing is. **Whoever changes the text of a TRDD, in the design, the
    development, a test or a review, evaluates its dependencies again in the same turn** and
    corrects them with `{{3P_BIN_DIR}}/trddgrep set <id> depends-on "[TRDD-<id>]"`: a failed test can
    show that another part of the project is needed first. Details: the reference.
19. **`key-phrases:` are how a TRDD is found**, such as `[frontend-testing, database-security-audit]`:
    each names one precise subject in lower-case words joined by hyphens, and is searched as a whole.
    Similar ones exclude each other: `frontend-testing` is not `backend-testing`. Find by one with
    `{{3P_BIN_DIR}}/trddgrep --key-phrase <phrase>`.
20. **The design and the plan are written by an expert and reviewed by another one** (USER,
    2026-12-07). In the columns `design` and `plan` the main agent spawns an expert subagent of the
    TRDD's domain (for example an expert on mods for a mod, an iOS expert for an iOS app feature) to
    write the design and the implementation plan. A generic worker is never trusted with them.
    Another expert agent, never the author, reviews the design (column `design_ai_review`) and the
    plan: a TRDD does not go on to `design_human_review` or `todo` without the review of its design,
    and does not leave `plan` without the review of its plan. An expert subagent writes its design,
    plan or review in `design_dev/` and reports the path; the main agent alone decides whether to
    accept it and copies the accepted text into the TRDD body (step 17). **Where there is no
    expert, the main agent is the fallback.** If no expert agent specialized in the task is
    available, the main agent writes the design and the implementation plan itself. If no expert
    agent can review them, it also does the review itself, and may correct its own design and plan
    as often as it needs, on its own responsibility. Before it designs and before it plans, the
    main agent spawns Haiku subagents to investigate, measure and research what the design or the
    plan depends on, and designs or plans only from their verified findings.

## `review-after:` — the expiring, self-releasing park

`review-after: YYYY-MM-DD` parks a TRDD from drift checks until that date — opt-in only
(`backburner` stays drift-eligible by default). MUST be a snooze, not a mute, and MUST fail
OPEN on a malformed date. Full grammar + rationale: the reference.
No checker that snoozes drift reports on this field ships with this plugin. It blocks nothing: a
date never moves a TRDD into `blocked`.

## `unblock-when:` — conditions that release a `blocked` TRDD

`unblock-when: [<pred>, ...]` (kinds: `trdd:`, `issue:`, `file:`, `log:`, `date:`, `decision:`) is in
the schema, and this plugin does not act on it: here only `depends-on:` decides when a TRDD is
blocked (step 18). Do not add it to a new TRDD. Lint warns (`UNBLOCK-WHEN-INACTIVE`) on a non-empty
list outside `column: blocked`. Full grammar: the reference.

## Cross-project scope discriminators

Additive, lint-enforced incrementally: `project-id:` — PROJECT discriminator (`scope:
project` SHOULD carry it; `scope: user`/`local` MUST NOT). `host-id:` — the `scope: user`
discriminator. `repo:` — per-TRDD annotation, not a discriminator. Full grammar: the
reference.

## Authoring, in short

Route the scope (1) → mint id + timestamps (2) → minimal frontmatter → `column: backburner`
(`live_auditing` for an audit TRDD) → the same ISO datetime in BOTH `created:` and `updated:`
→ the prose → note the id in the session's own in-flight task tracking, if it has any. A
**PROJECT** TRDD is then `git add`-ed **by
name** and committed (`docs: add TRDD-<id8> — <summary>`); report the id + commit. A **LOCAL**
one is in no repo — report the id + path.

Resuming later: `find` the id across every scope root with `-iname` (never `-name`, never an
`ls` glob — step 2) → read the **STATE block first**; on disagreement it wins over the
frontmatter (hand-edits beat stale fields) — then fix the frontmatter. Exact command + why
`-iname`: the reference.

## Does NOT apply to

Only what is not work: answering a question, reading, reporting a status. Everything else is a
TRDD, however small: a small task gets a small TRDD (the minimal frontmatter of step 5), never an
exemption. A scratch file (a brief for a worker, a batch input, a draft) is temporary and is never
the record. A scenario test and a report are files of their own kind; the work that produces them
or follows from them is a TRDD. An ISSUE is never one of the exceptions: it gets its TRDD however
small it is, and a `TODO:` comment that records one carries its `TRDD-<id8>` (step 16).
