# TRDD: Task Requirement Design Documents (v2)

> **Layering note.** This is the UNIVERSAL BASE (IND) of the 3-pillars
> design system — it assumes nothing beyond a git repo and one Claude.
> In a standalone project the project's own Claude performs every duty
> named here and the USER is the sole approver. When the project is a
> registered ai-maestro agent workdir, the server installs an overlay
> (`aimaestro-trdd-approval.md` and siblings, in the workdir's
> `.claude/rules/`) that EXPANDS this base with multi-agent transition
> authority, approval tiers, and title-based routing — the overlay never
> restates this base.

**Rule:** the TRDD is the unit of work of a project. USER, 2026-11-18:
"everything is inside a TRDD and a TRDD can be anything." Every piece of work — an order of the
user, a feature, a fix, a plan, a decision, a question that waits for an answer, an idea, an
audit, an issue met while working (see "Every issue met while working becomes a TRDD") — is a **TRDD** before work on it starts: one `.md`
file under `design/`, with a grep-first YAML frontmatter carrying the structured
state and a body carrying the prose. It moves through the kanban columns as the stages of its
development. Nothing about the development of the project lives only in a chat, a todo list, a
scratch file, a report, a memory note or a commit message. A TRDD is **PROJECT-**, **LOCAL-**,
or **USER-scoped** (see "Scope routing — the LOCAL/PROJECT/USER model, and why" for the roots).
A PROJECT TRDD is a git-tracked artifact of the project; a LOCAL or USER TRDD is never pushed with it.
The frontmatter alone answers the ordinary questions about a TRDD (its column, owner, dependencies):
a tool does not have to parse the body for them.

This is **v2** of the TRDD rule. It supersedes v1
(`status:`-based enum + minimal frontmatter). v1 TRDDs continue to work
through the migration path in [Migration from v1](#migration-from-v1);
new TRDDs use v2.

## What's new in v2

- **`column:` replaces `status:`**. The 22-column kanban board,
  `blocked` included, is the canonical state machine.
- **NPT and EHT relationships** — every TRDD can spawn Necessary
  Prerequisite Task children (`npt:`) and Effects Handling Task children
  (`eht:`). What a TRDD depends on is in `depends-on:`; `blocked-by:` is computed from it.
- **8-char id reference syntax** — `TRDD-K3QX9P2W` or `#K3QX9P2W` is
  the canonical short form (UPPERCASE base36, no UUID).
- **Full delivery / verification / impact metadata** — `release-via:`,
  `test-requirements:`, `audit-requirements:`, `review-requirements:`,
  `runtime-targets:`, `impacts:`, etc.
- **Design-column 1→N split / N→1 group semantics** — the design pass
  can decompose a proto-TRDD into many full TRDDs (or merge several).
- **Per-rule citations** — `relevant-rules:` in frontmatter pins the rules a TRDD must comply
  with, by prefix class: a bare number is this project's own PRRD rule, `rule:<slug>` is a
  shipped `~/.claude/rules/<slug>.md`.
- **Backtracking — `implementation-commits:`** — the SHAs that landed
  this TRDD's code, so a bug discovered later can be traced to the TRDD
  that introduced it.

## Location

**Canonical path:** `<project-root>/design/tasks/TRDD-<YYYYMMDD_HHMMSS±HHMM>-<id8>-<slug>.md`

- `design/tasks/` lives at the project root and is committed to the repo.
- It MUST NOT be in the project's `.gitignore` — fix the gitignore if it is.
- `design/handoffs/` is the one home of the handoffs of a session. USER, 2026-11-18 (verbatim): "also add a new subfolder to the design folder: ./design/handoffs/ . All handoffs must go there." It has no lifecycle; in a PROJECT design root the board, a search, lint, validate and show never read a file there as a TRDD (tests/handoffs-folder.test.mjs). The same for the LOCAL and USER roots is not tested: the default board lists the PROJECT root only.
- TRDDs are NEVER saved in `docs_dev/` (gitignored) or `~/.claude/`
  (not project-scoped).

If `design/` or `design/tasks/` does not exist, create with `mkdir -p`.

## Filename format

```
design/tasks/TRDD-<YYYYMMDD_HHMMSS±HHMM>-<id8>-<slug>.md
```

A LOCAL card (in a LOCAL root, or kept in a project `design/` with `new --local`) ends in `_localscope.md`:
`TRDD-<YYYYMMDD_HHMMSS±HHMM>-<id8>-<slug>_localscope.md`. The suffix is not part of the slug.

Three components separated by `-`:

- `<YYYYMMDD_HHMMSS±HHMM>` — **creation timestamp**, compact form (no
  `:` in the offset → Windows-safe filesystem), local time + GMT delta.
  Generate via `date +%Y%m%d_%H%M%S%z`.
- `<id8>` — **8-char UPPERCASE base36 id** (`A-Z` + `0-9`, 36 symbols), e.g.
  `K3QX9P2W`. This IS the canonical id — there is **no separate UUID**. It is
  the **canonical short reference** in messages, commits, and citations
  (`TRDD-K3QX9P2W` or `#K3QX9P2W`). Lookups are **case-insensitive** (so
  `#k3qx9p2w` still resolves), but the id is always WRITTEN uppercase —
  filenames are case-insensitive on macOS/Windows, so an uppercase-only
  alphabet makes a same-file collision impossible. 36⁸ ≈ 2.8 trillion ⇒
  collision-free in practice (~2M TRDDs for a 50% chance); the create-time
  check below makes it exact.
- `<slug>` — kebab-case summary (2-4 words).

Generate the id (regenerate on the rare collision):

```bash
gen() { python3 -c "import random,string; print(''.join(random.choices(string.ascii_uppercase+string.digits,k=8)))"; }
ID8=$(gen); while ls design/tasks/TRDD-*-"$ID8"-*.md >/dev/null 2>&1; do ID8=$(gen); done
```

Example filename:

```
design/tasks/TRDD-20260602_115300+0200-K3QX9P2W-maintainer-title.md
```

## Frontmatter — the v2 spec

Every TRDD frontmatter is **grep-first**. The invariants:

1. **One field per line.** No multi-line strings, no folded scalars
   (`>`, `|`), no nested mappings.
2. **Lists are flow-style.** `[a, b, c]` — not block style.
3. **Enum values are bare kebab-case.** `not-started`, `in-progress`,
   `blocked`, `deploy`, `live`, etc. — never quoted, never capitalised.
4. **Titles never contain colons.** Use em-dash `—` or hyphen.
5. **Dates are ISO 8601 + local TZ offset.** Format
   `%Y-%m-%dT%H:%M:%S%z` (e.g. `2026-06-02T11:53:00+0200`). Generate via
   `date +%Y-%m-%dT%H:%M:%S%z`.
6. **No trailing whitespace, no trailing comments** on data lines.

### Full schema (organised by purpose)

```yaml
---
# ─────────── 1. IDENTITY (mandatory)
trdd-id: K3QX9P2W                        # canonical id — 8-char UPPERCASE base36 (no separate UUID)
title: <single line, ≤80 chars, no colons>
column: backburner                       # kanban state (see "Column enum" below)
status: tasked                           # proposed | tasked | archived — the folder it lies in, never how far the task is
review-after: null                       # YYYY-MM-DD — opt-in, never inferred; snoozes
                                          # drift checks until this date (see "review-after:" below)
created: 2026-06-02T11:53:00+0200        # ISO 8601 + local TZ
updated: 2026-06-02T11:53:00+0200        # bump on EVERY edit
scope: project                           # project | local | user (janitor#103); absent = project;
                                          # the PATH is authoritative — this field is a lint target
project-id: my-project                   # the PROJECT discriminator, stable + repo-independent;
                                          # scope=project SHOULD carry it; scope=user|local MUST NOT
host-id: null                            # the scope=user discriminator — which host's global board
repo: null                               # per-card ANNOTATION: which repo of a multi-repo project
                                          # this card touches (not a discriminator — project-id is)

# ─────────── 2. OWNERSHIP
created-by: main-session                 # WHO AUTHORED IT — set once, never changes hands
current-owner: main-session              # session name with write-lock on body
assignee: main-session                   # who executes (standalone: always this project's Claude)
priority: 3                              # 0 = highest, 9 = lowest
severity: LOW                            # CRITICAL | HIGH | MEDIUM | LOW | NIT
effort: M                                # S | M | L | XL — rough size estimate
labels: [auth, refactor]                 # words that group TRDDs; no decision depends on one
key-phrases: [frontend-testing]          # the phrases by which this TRDD is found, each searched as a whole

# ─────────── APPROVAL (the tool writes these; `approved` changes only with an approval or a refusal)
min-approval-requirement: none           # none | orchestrator | chief-of-staff | manager | user | maestro; lowered only on an order of the user, claimed with set … --approver user --reason and logged
approved: true                           # true | false | rejected
approval-judge: user                     # who approved or refused
approval-datetime: 2026-06-02T11:53:00+0200
mandate: true                            # the writer had the authority to start without asking
mandated-by: user                        # the authority behind the mandate

# ─────────── 3. CLASSIFICATION
task-type: bugfix                        # feature | bugfix | refactor | docs | infra | security | artifact | spike | audit
artifact-kinds: []                       # only when task-type=artifact; e.g. [icon, sound, html]

# ─────────── 4. RELATIONSHIPS (flow-style — grep `^npt:` returns one line per TRDD with full list)
parent-trdd: null                        # the TRDD that spawned this one
derived: true                            # this one is in npt or eht of its parent; its own npt and eht are empty
derived-kind: eht                        # npt | eht — the list of the parent that holds it
derived-trdds: [TRDD-71A2239A]           # TRDDs created to cover the holes that this one would open
npt: [TRDD-K3QX9P2W]                     # Necessary Prerequisite Tasks
eht: [TRDD-71A2239A]                     # Effects Handling Tasks
depends-on: [TRDD-K3QX9P2W, my-lib:TRDD-M7BZ4X1Q, my-tool]  # everything this one depends on, completed or not
blocked-by: [my-lib:TRDD-M7BZ4X1Q, my-tool]  # COMPUTED: the entries of depends-on that are not completed yet
unblock-when: []                         # in the schema, without effect in this plugin (see below)
supersedes: []                           # TRDDs this one replaces
superseded-by: []                        # populated when column=superseded
pre-block-column: null                   # written by the tool: the column to return to when blocked-by is empty
pre-fail-column: null                    # written by the tool: the column the TRDD had before `failed`
relevant-rules: [3, 27, 64.134]          # prefix class (janitor#144): bare = PRRD rule number
                                          # (latest version; n.v = pinned); rule:<slug> = a
                                          # shipped ~/.claude/rules/<slug>.md — see PRRD
                                          # prrd-design-rules.md "Cross-reference with TRDDs"

# ─────────── DESIGN
design-included: false                   # true when the text holds a design after the line <!-- @trdd:design-body -->
design-approved: false                   # true when that design passed its review
first-design-draft: null                 # when the design was first written
last-design-revision: null               # written by the tool when a review sends the design back

# ─────────── 5. DELIVERY
release-via: publish                     # publish | deploy | none
delivery: pull-request                   # pull-request | direct-push
target-branch: main
feature-branch: null                     # null until created
merge-strategy: squash                   # squash | merge | rebase
must-pass-tests-before-merge: true
publish-target: null                     # marketplace / registry name — when release-via=publish
publish-channel: null                    # stable | beta | nightly — when release-via=publish
deploy-target: null                      # staging | production | dev-server | <custom> — when release-via=deploy
soak-duration: null                      # e.g. "24h" — time TRDD lives in live_auditing after deploy

# ─────────── 6. VERIFICATION REQUIREMENTS
test-requirements: [unit, integration]   # subset of: unit | integration | e2e | dev-browser-headless | performance | lint | typecheck
audit-requirements: []                   # subset of: security-scan | adversarial-scan | dependency-audit | license-check | accessibility
review-requirements: [human-review]      # subset of: human-review | human-evaluation | code-review | design-review
fixtures: [sample-pdf]                   # named fixtures the test suite needs
required-credentials: [github-pat]       # required user-supplied secrets
runtime-targets: [macos, linux]          # platforms/envs this must pass on; "docker" if container required
docker-image: null                       # only when "docker" is in runtime-targets

# ─────────── 7. IMPACT
impacts: [install-script, dependencies]  # subset of: install-script | dependencies | config-schema | migration | public-api | ci-pipeline
migration-direction: null                # forward | backward | both — when migration in impacts

# ─────────── 8. RUNTIME EVIDENCE (mutated as work proceeds)
attempts: 0                              # implementation attempts
test-failures: 0                         # cumulative failure count
last-test-result: not-run                # not-run | pass | fail | partial
last-test-at: null
implementation-commits: []               # SHAs where this TRDD's code landed — primary backtracking field
pr-url: null
ci-runs: []                              # CI run URLs/IDs
published-version: null                  # populated when column reaches published; e.g. "2.10.1"
published-at: null                       # ISO timestamp when published
live-since: null                         # ISO timestamp when deployed live

# ─────────── 9. AUDIT-FLOW (only when task-type=audit)
audit-trigger: null                      # alert | sentry | log | scheduled | manual | user-report
audit-target: null                       # which deployed component is under audit
audit-evidence: []                       # links/paths to logs, sentry events, screenshots
audit-conclusion: null                   # null while investigating | benign | issue-confirmed

# ─────────── 10. EXTERNAL (optional, free-form)
external-refs: []                        # e.g. ["github.com/.../issues/42", "jira:PROJ-123"]
---
```

### `review-after:` — the expiring, self-releasing park (janitor#132)

`review-after: YYYY-MM-DD` tells a drift check to honour a deliberately parked TRDD until that
date, then check it normally again — the snooze expires on its own. It is **opt-in and never
inferred**: `backburner` remains drift-eligible by default, exactly as before this field
existed; a TRDD is only exempted when it carries the field explicitly.

Two properties are deliberate and MUST survive any reimplementation:

- **A snooze, not a mute.** A bare "shelved" label would silence the TRDD forever — the same
  failure class as a temporary ai-maestro-janitor `/janitor-global-disarm` that went unnoticed for ~33h because
  nothing carried its duration or reason. A DATE expires by itself, so a park a human forgets
  re-surfaces on its own.
- **Fails OPEN.** A malformed or unparseable date (including a nonsense calendar date, e.g.
  `2026-02-31`) is treated as "no `review-after:`" and the TRDD goes back on the normal drift
  path. A snooze that failed CLOSED would let a typo hide work indefinitely — strictly worse
  than the nag it replaces.

The match is **line-anchored at column 0** (`^review-after:\s*YYYY-MM-DD\s*$`), so a body
paragraph that merely *discusses* the field (e.g. quoting it in prose) is not mistaken for a
real park. No checker that snoozes drift reports on this field ships with this plugin. It blocks
nothing: a date never moves a TRDD into `blocked`.

### `depends-on:` and `blocked-by:` — what a TRDD depends on

USER, 2026-12-23: "depends-on is the true list of dependencies. blocked-by is a subset of the
depends-on list, specifically those that are not completed yet. all id in the blocked-by must be
present in depends-on, but the opposite is not true."

The task itself decides what it depends on, as the text of the TRDD describes it; the field only
records it, so that it is remembered. Evaluate the task, and name every TRDD that has to be
completed first. Evaluate it again, in the same turn, whenever the text changes: in the design,
the development, a test or a review. When a test fails and another part of the project turns out
to be needed first, create the TRDD for that part and name it.

An entry has one of three forms: `TRDD-<id>`; `<project-id>:TRDD-<id>` for a TRDD that another
project owns; `<project-id>` for a whole project. Never a command, a search pattern, an issue
address or `decision:<who>`: something that has no TRDD gets one first, and the address of an issue
goes in `external-refs:`. An entry stays in the list after it is completed.

Write it with `{{3P_BIN_DIR}}/trddgrep set <id> depends-on "[TRDD-<id>, …]"` or with
`new --depends-on`. In the same write the tool

- computes `blocked-by:`, which nobody writes by hand;
- moves the TRDD to `blocked` when one entry is not completed, and records `pre-block-column:`.

When a TRDD is completed (`complete`, `completed`, `published` or `live`), the tool updates every
TRDD of the same corpus that depends on it, and returns those with nothing left open to their
former column. A cancelled or superseded TRDD is not completed: name what takes its place, or take
the entry out. A whole project has no completed state, so its entry blocks until you take it out.
While `blocked`, a TRDD can still be cancelled, superseded or marked as failed.

Lint reports a `blocked-by:` or a column that does not follow from `depends-on:`
(`BLOCKED-BY-STALE`), and a `blocked-by:` written by hand before the field existed
(`BLOCKED-BY-BY-HAND`). `fix <id>` corrects both, except an entry that names no TRDD.

### `key-phrases:` — how a TRDD is found

USER, 2026-12-23: "it would be more correct call them 'key-phrases', since they are rarely composed
by one single word. Even similar key-phrases are mutually exclusive".

Each names one precise subject in lower-case words joined by hyphens: `frontend-development`,
`backend-testing`, `database-management`, `incident-response-testing`, `backend-security-audit`.
`{{3P_BIN_DIR}}/trddgrep --key-phrase <phrase>[,<phrase>]` finds the TRDDs that hold exactly that
phrase, never one that shares a word with it. They serve only the search.

### `unblock-when:` — in the schema, without effect in this plugin

A list of conditions under which a card would leave `blocked`: `trdd:<id> terminal` ·
`issue:<owner/repo#N> closed` · `file:<repo-relative path> exists` · `log:<repo-relative path>
matches <regex>` · `date:>=YYYY-MM-DD` · `decision:<who>`. In this plugin only `depends-on:` decides
when a TRDD is blocked, so do not add the field to a new TRDD. The tools leave it as it is where it
stands; `fix` reads its `trdd:` conditions as references when it looks for related TRDDs, and
another plugin may act on it.

### Minimal TRDD (most fields use defaults)

```yaml
---
trdd-id: M7BZ4X1Q
title: Add e2e test for password reset flow
column: backburner
created: 2026-06-02T11:53:00+0200
updated: 2026-06-02T11:53:00+0200
current-owner: main-session
task-type: feature
parent-trdd: TRDD-K3QX9P2W
test-requirements: [e2e, dev-browser-headless]
relevant-rules: [3]
---
```

A trivial TRDD uses 6-10 fields. A complex one uses 25+. Absent fields
take documented defaults. **The schema is closed** (USER, 2026-12-23: "the resulting
schema is binding and cannot be modified at all unless I decide to change something"): no agent,
tool or project adds a field. `trddgrep` refuses a write that would add any other name, and lint
reports one on an open TRDD as `FIELD-UNKNOWN`. What has no field goes in the text of the TRDD.

## Column enum (19 lifecycle columns and 3 exceptions)

`column:` replaces v1's `status:`. Values, in lifecycle order:

| Group | Column | TRDD lives here when… |
|---|---|---|
| **ENTRY** | `backburner` | not yet approved |
| | `approval` | waiting for the approver named by `min-approval-requirement:` |
| **DESIGN** | `design` | approved; the design is written into the TRDD; may 1→N split or N→1 group |
| | `design_ai_review` | an expert agent that did not write the design reviews it (the main agent where the project has none) |
| | `design_human_review` | the USER reviews the design; skipped when `min-approval-requirement: none` |
| **PREPARE** | `todo` | approved and designed, waiting to be worked |
| | `verify_assumptions` | every claim in the TRDD is being verified |
| | `plan` | the implementation plan is being written, and reviewed by another expert agent (the main agent where the project has none) |
| | `dispatch` | planned; waiting for `assignee:` |
| **WORK** | `dev` | assignee implementing (new code OR fixes, same column) |
| | `testing` | tests + audits running; failures return to `dev` |
| | `ai_review` | code review by AI agents |
| | `human_review` | human eyes required (`review-requirements:` includes `human-review`) |
| **READY** | `complete` | requirements met + tested; not yet shipped |
| **SHIP (tools)** | `publish` | actively publishing tool / package |
| | `published` | terminal: users can install the version with this TRDD's work |
| **SHIP (services)** | `deploy` | actively deploying service |
| | `live` | terminal: real traffic reaches this TRDD's code |
| **OPERATE** | `live_auditing` | post-deploy monitoring window, or the entry column of an audit TRDD |
| **EXCEPTIONS** | `blocked` 🔴 | RED: something in `depends-on:` is not completed yet |
| | `failed` | the attempt failed; stays on the board and can be retried |
| | `superseded` | terminal: replaced by split/group children |

**Pipeline flows by `release-via:`** (parentheses mark a column that may be passed over):

```
release-via: publish (tool TRDDs):
  backburner → approval → design → design_ai_review → (design_human_review)
    → todo → verify_assumptions → plan → dispatch → dev → testing → ai_review
    → (human_review) → complete → publish → published

release-via: deploy (service TRDDs):
  backburner → approval → design → design_ai_review → (design_human_review)
    → todo → verify_assumptions → plan → dispatch → dev → testing → ai_review
    → (human_review) → complete → deploy → live → (live_auditing)

release-via: none (internal TRDDs):
  backburner → approval → design → design_ai_review → (design_human_review)
    → todo → verify_assumptions → plan → dispatch → dev → testing → ai_review
    → (human_review) → complete

audit TRDD (task-type: audit):
  enters at live_auditing, returns to complete if benign, or to dev if an issue is confirmed
```

`backburner` and `approval` may also be passed over when `approved: true`.

`blocked` is **orthogonal**: any working column can divert to `blocked`
when something in its `depends-on:` is not completed, and the TRDD returns to its
`pre-block-column:` when nothing is.

## Design-column 1→N split / N→1 group semantics

The `design` column is unique: the design pass can take ONE input and
produce MANY outputs (split), or take MANY inputs and produce ONE output
(group).

**Split (1 → N)** — a complex proto-TRDD becomes N parallel tasks:

- `T_parent.column` → `superseded`
- `T_parent.superseded-by` ← `[T_child1, T_child2, T_child3]`
- Each `T_childN`:
  - `parent-trdd: T_parent`
  - `supersedes: [T_parent]`
  - `column: dispatch` (or `design` if further design is needed)
  - All other frontmatter authored fresh

**Group (N → 1)** — several proto-TRDDs are merged into one larger task:

- Each input `T_in_n.column` → `superseded`
- Each `T_in_n.superseded-by` ← `[T_combined]`
- `T_combined`:
  - `supersedes: [T_in_1, T_in_2, T_in_3]`
  - `parent-trdd: null` (or first input's parent)
  - `column: dispatch`
  - Frontmatter merged thoughtfully (test-requirements, impacts, etc. → union)

## NPT vs EHT semantics

Both are children spawned BY a TRDD; they differ in WHY:

- **`npt:` — Necessary Prerequisite Tasks** — these must complete
  BEFORE the parent enters `dispatch` or `dev`. The tool puts each in `depends-on:` too.
  Example: "Refactor auth module" depends on "Update auth schema first".
- **`eht:` — Effects Handling Tasks** — these handle the CONSEQUENCES
  of the parent's work. They are **post-conditions**, not preconditions —
  the parent can land its code, but it can't reach `complete` until its
  EHTs are also closed.
  Example: "Refactor auth module" needs EHTs "Update all callers of
  authenticate()", "Update auth-related docs", "Re-test downstream
  consumers".

A parent's transition to `complete` is gated on:

```
(column == ai_review or human_review)  ─ tests + reviews passed
  AND  every child in (npt: ∪ eht:) is in a terminal column
       (complete | published | live | superseded)
```

**A parent whose flock is still open is not complete — it is `blocked`.** Not
"complete with follow-ups", not "complete pending EHTs": the kanban column reads
`blocked`, `depends-on:` names every open child (add an open EHT there when it is all
that is left), and `pre-block-column:` records where it was. The parent's own tests going green is not completion; completion is
the change **plus the holes it opened being closed**. `blocked` is the only honest
column for "my work is done, my flock is not" — the TRDD is blocked, on itself.

### Derived TRDDs are MANDATORY, not optional (the platelet rule)

USER, 2026-12-23: the `derived-trdds:` field "will list the TRDDs that were created to bridge or
cover the holes that would be created by the TRDD implementation. The agent creates a series of TRDDs
that are needed for the main TRDD to work without breaking the program or leaving vulnerabilities or
design holes."

Create each with `{{3P_BIN_DIR}}/trddgrep new --title … --task-type … --parent <id> --derived eht`
(or `npt` when it has to be completed before the work starts). That writes `parent-trdd:`,
`derived:` and `derived-kind:` in the new TRDD and lists it in `derived-trdds:` and `eht:` or `npt:`
of its parent, in one step.

**A TRDD is authored together with its derived TRDDs — its NPTs and EHTs.** No
change exists in isolation; everything affects what is around it. If TRDDs are
the red blood cells of the system, the derived TRDDs are the **platelets**: they
close the holes the change opens. A TRDD shipped without them does more damage
than good, because the change lands and the holes stay open.

So `eht: []` is not a default. **It is an assertion — "this change touches
nothing around it" — and it is usually false.** Any TRDD that alters an
observable behavior (an API response shape, a status field, a rendered state, a
timing, an error code) owes one EHT per downstream surface that behavior reaches.
Any TRDD that depends on work not yet done owes an NPT.

The gate above is what gives the rule teeth: a parent cannot reach `complete`
while an EHT is open. Prose in a STATE block is not a platelet — it cannot be
assigned, it does not block `complete`, and nothing bleeds when it is ignored.

**But verify each platelet before authoring it.** A derived TRDD invented to
satisfy a quota is worse than none: it dilutes the ones that matter and it
misstates the blast radius. The test is mechanical — name the downstream surface,
then go read it. If it has no consumers, there is no hole; record the verified
non-effect inside a sibling EHT so nobody re-derives it. Platelets clot holes;
they do not clot healthy vessels.

### A derived TRDD has no derived TRDDs — the depth is exactly 1

**A derived TRDD may not spawn derived TRDDs of its own.** It either contains
every change it needs, or it is *accompanied* by further derived TRDDs —
**siblings under the same parent**, never children of itself.

```
this TRDD is derived   ⇒   npt: []   and   eht: []
no TRDD may name a derived TRDD as its `parent-trdd:`
```

Without this, the platelet count is unbounded: each patch's own side effects
spawn patches, those spawn patches, and the parent's `complete` gate — *all
children terminal* — recurses forever over a tree nobody can enumerate. At
depth 1 the flock is a **finite, enumerated set written on the parent**, so the
gate is decidable by one file read plus one `column:` check per child. The
depth rule and the completion gate are one design; neither works alone.

**Sibling ordering is `depends-on:`, never `npt:`.** The two edges look alike
and are not. `npt:`/`eht:` are **derivation** edges — this TRDD spawned that one
— and they alone establish parenthood. `depends-on:` is an **ordering** edge —
this TRDD cannot proceed until that one resolves — and it establishes nothing.
When derived TRDD *A* must wait on its sibling *B*, that goes in `A.depends-on`;
`B` stays exactly where it already is, in the parent's `npt:`/`eht:`. Putting
`B` in `A.npt:` would give `B` two parents and re-introduce the depth this rule
forbids.

**Flattening loses one thing, and it is written down rather than modelled.** When
an effect of a derived TRDD becomes its sibling, the graph no longer records
*which* flock member caused it — only that both belong to the same parent. Say it
in the new TRDD's STATE block ("this is an effect of *B*'s fix, commit `<sha>`").
A finite, decidable flock plus one prose sentence beats an exact tree nobody can
enumerate.

**So how is a derived TRDD gated by its own effects?** By `depends-on:`, which is
the whole reason the ordering edge exists. A derived TRDD *B* that opens a hole
gets a new sibling *C* covering it — registered in the **parent's** `eht:`, since
`B.eht` must stay empty — and *B* lists `C` in `B.depends-on`. *B* then cannot
reach `complete` while *C* is open, exactly as if *C* were its child. The
completion gate is unchanged; only the field carrying it moves. Read together:
the **parent** owns the derivation (who spawned whom), each **member** owns its
own ordering (who waits on whom), and no edge crosses a generation.

## The 8-char id reference syntax

Every TRDD's `trdd-id` IS its canonical short form — an 8-char UPPERCASE
base36 id (`A-Z` + `0-9`); there is no separate UUID:

| Form | Meaning |
|---|---|
| `TRDD-K3QX9P2W` | Full short reference — canonical in commits, PR comments, messages |
| `#K3QX9P2W` | Casual short form — appropriate in chat / Slack-like contexts |
| `K3QX9P2W` | Bare id — accepted by `{{3P_BIN_DIR}}/trddgrep show` as input (matched case-insensitively) |

Tools resolving the short form scan filenames for the
`TRDD-<TS>-<id8>-<slug>.md` pattern (case-insensitively); 36⁸ ≈ 2.8
trillion values ⇒ collision-free in practice. Collisions are prevented at
creation time (regenerate-on-hit), never repaired after the fact.

## STATE head section (mandatory once a TRDD spans >1 session)

Carried over from v1. A TRDD that grows across sessions becomes an
append-only chronological log. Reading it top-down hits the OLDEST
(often SUPERSEDED) facts first — and a compaction summary can carry
those stale facts forward as if current. To stay summary-proof, every
TRDD that spans more than one session MUST carry a **STATE head block**
immediately after the title, before the first body section:

```markdown
## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — <date>
```

It is the SINGLE SOURCE OF TRUTH, kept current on every edit, and
contains:

- **Current state** of each component (done / broken / pending).
- **NEXT ACTION** — the one concrete next step, runnable as written.
- **Load-bearing facts / gotchas** the work depends on.
- **SUPERSEDED — do NOT carry forward** — an explicit list of stale facts.
- **Durable artifacts to read before acting** — paths to reports/specs
  holding the evidence behind the plan.

The STATE block is body content, not frontmatter — its purpose is to
catch a model who reads the body before the frontmatter (which still
happens with current Read-tool behavior).

## Reports are evidence; decisions become TRDDs

Carried over from v1. A **report** (audit, research synthesis, option
benchmark) presents DATA. It lives under `reports/` (git-tracked, succinct, sanitized; raw or private in gitignored `reports_dev/`) and is
not a plan. The moment a report leads to a DECISION, that decision MUST
be written into a TRDD — a NEW TRDD, or by EXTENDING an existing TRDD's
STATE block / plan steps.

## Everything is a TRDD

<!-- cspell:ignore projet (verbatim USER quote below) -->
USER, 2026-11-18 (verbatim): "in the 3-pillars-tasks-management system TRDDs are the blood cells of the project development. everything is inside a TRDD and a TRDD can be anything. cards are temporary scratch files. TRDDs are the building blocks of a projet, each one moving through the kanban columns as stages of development. don't waste time on cards. this very plugin must instruct with rules the agents to use the TRDDs for everything."

Why: what is not a TRDD is not on the board, so it cannot be pulled, moved through the stages or
closed. The board's columns are the stages of a TRDD's development.

## Every issue met while working becomes a TRDD

USER, 2026-11-18 (verbatim): "all issues you encounter must be converted into TRDDs to be
solved. do you understand this fundamental rule of the 3-pillars tasks management system?"
and, to make it permanent: "write that rule into the dna of this plugin".

Everything below the quote is the reading of the agent that wrote this section; the USER can
change it.

**Why.** The board is the only place work is pulled from. An issue that exists as a line in
another card, a chat sentence, a report or a commit message cannot be assigned, cannot be
moved and blocks nothing, so nobody is solving it. The rule comes from a session that met
about seventeen issues while it built one card and left each of them as a line in that card
or in the conversation.

**What counts.** A defect. A failed or flaky check, also when a rerun passes. A tool that
misbehaves, also when a workaround exists. A result nobody can explain. A rule that was
broken, also when the agent itself broke it. A risk that was accepted. A question left open.
A review finding that is accepted and that the same change does not fix.

**What does not.** A mistake of the change being written that is fixed before that change
is committed (a compile error, a test of the new code that fails while it is written): that
is the work itself. A review finding that is rejected: it is answered with its reason.

**Fixed on the spot.** An issue that is not part of the change being written still gets its
card when it is fixed at once. The card is closed with the fix commit in
`implementation-commits:`: that field is how a later bug is traced back, and one atomic task
per TRDD keeps the fix out of the card in work.

**Another project's issue.** It gets a card here that holds the evidence (the command, the
output, the versions). Reporting it to its owner is an outward-facing act and stays with the
USER.

**Janitor and repo maintenance.** USER, 2026-12-07 (verbatim): "all the issues that a main
agent found must be converted into TRDD (unless they are related to the janitor or to the repo
maintainance, in which case just opening a janitor tiket would be enough)." Where the
ai-maestro-janitor plugin is installed, the janitor ticket the main agent opens stands for the
card of such an issue (step 16 of the rule `trdd-design-tasks.md`). A change to the project itself, a decision about it, or a bug
in its code is never such an issue: it gets a TRDD.

**Recurrence.** Search the board first. When an OPEN card covers the same issue, and reading
that card confirms it (a similar title is not proof), append the new evidence there. A
terminal card is frozen: mint a new card that cites it.

**Relation to the card in work.** An issue caused by the change of the card in work is a
hole that change opened, so it is a derived card: listed in that card's `eht:`, and the work
cannot reach `complete` while it is open. When the card in work is itself derived, the issue
is its sibling: in the parent's `eht:` and in the `depends-on:` of the card in work (see "A
derived TRDD has no derived TRDDs"). An issue that stops the work goes in `depends-on:`. An
issue only met along the way stands alone.

**Column and scope.** The card enters like every card: `backburner`, with the scope routing
of the Location section (events of one machine or one session are LOCAL). Minting is not
solving: the card is then pulled like any other.

**What tools cannot do.** No lint can find an issue that was never written down. This rule
binds the agent, not a detector.

## Todo list cross-reference

> **The dedicated todo tools are gone by default.** Claude Code 2.1.233 removed
> `TaskCreate`/`TaskGet`/`TaskUpdate`/`TaskList` and `TodoWrite` on Opus 4.8, Sonnet 5, Fable 5,
> Mythos 5 and newer (`CLAUDE_CODE_ENABLE_TODO_TOOLS=1` restores them). So this section is about
> whatever in-flight tracking the session actually has — it is no longer a promise that a task
> tool exists. Where a session has none, the TRDD itself is the tracking.

Every in-flight task entry that references a TRDD MUST include its
`TRDD-<id8>` id in its subject or description:

```
"Implement the password-reset flow (TRDD-A58A02C4)"
```

From a todo list entry, you can grep `design/tasks/` for the prefix and
land directly on the spec file.

## Workflow

### Authoring a TRDD (from any column)

1. Generate the 8-char id (regenerate on the rare collision):

   ```bash
   # 8-char UPPERCASE base36 id. There is no UUID. Uppercase-only because macOS/
   # Windows filenames are case-insensitive — a lowercase letter could fold onto an
   # existing id and overwrite its file. The while-loop is the create-time collision
   # check: re-roll until no TRDD already owns this id (36⁸ ≈ 2.8e12, so ~never).
   gen() { python3 -c "import random,string; print(''.join(random.choices(string.ascii_uppercase+string.digits,k=8)))"; }
   TID=$(gen); while ls design/tasks/TRDD-*-"$TID"-*.md >/dev/null 2>&1; do TID=$(gen); done
   SHORT=$TID   # the 8-char id IS the canonical id; SHORT kept as an alias for the steps below
   ```

2. Capture timestamps:

   ```bash
   TS=$(date +%Y%m%d_%H%M%S%z)
   ISO=$(date +%Y-%m-%dT%H:%M:%S%z)
   ```

3. Ensure `design/tasks/` exists; verify `design/` is NOT in `.gitignore`.
4. Create the TRDD at `design/tasks/TRDD-$TS-$SHORT-<slug>.md` with the
   mandatory frontmatter; initialise `column: backburner` (or
   `live_auditing` for audit TRDDs), `trdd-id: $TID`, same ISO datetime
   in BOTH `created:` and `updated:`. Write the prose.
5. Note the TRDD id in the session's in-flight task tracking, if it has any.
6. Stage and commit:

   ```bash
   git add "design/tasks/TRDD-$TS-$SHORT-<slug>.md"
   git commit -m "docs: add TRDD-$SHORT — <short description>"
   ```

7. Tell the user the TRDD ID + commit hash.

### Transitioning a TRDD between columns

In a standalone project the project's own Claude performs every transition
(the approval-gated ones with USER sign-off, see the folder lifecycle
below). WHO may trigger each transition in a multi-agent setup is
defined by the ai-maestro overlay (`aimaestro-trdd-approval.md`) when
installed.

**Which moves are legal.** `move`, and `archive --as <column>`, refuse a move
that these rules do not allow, and the refusal names the columns it would skip.
Move the TRDD through them one at a time, each when its work is done. When they
do not apply, pass `--allow-skip` with `--reason <why>`: the Approval log then
names what was skipped. `--allow-skip` passes no other check. Every move writes
a line in the Approval log, with or without a reason.

1. The position of a column is its place in `order`, then `after_complete.publish`, then `after_complete.deploy` of the table below. `completed` counts as `complete`.
2. The path of a TRDD is `order`, plus the `after_complete` list named by its `release-via:` (nothing when that is absent or `none`).
3. Forward: legal when the target is on the path and every path column strictly between the current column and the target is optional. The current column need not be on the path.
4. Optional: a column listed in `optional` with `true`, or whose condition holds. `equals`: the field, read as text, equals the value; an absent field does not. `lacks`: the list field does not contain the value; an absent field lacks it.
5. Backward: always legal.
6. A TRDD may enter any column of `from_any` from any column.
7. Leaving `blocked` or `failed`: legal up to the column recorded in the field named by `return_to`, or any earlier one; with no record, no further than `missing_record`. `cancelled` and `superseded` are always legal. The recorded column is the last lifecycle column the TRDD held, so moving between `blocked` and `failed` keeps it. A TRDD in a column with no place in the order, such as `superseded`, goes no further than `missing_record` either.
8. Moves inside `design/proposals/` are outside this table.

```json
{
  "order": ["planned", "backburner", "approval", "design", "design_ai_review", "design_human_review", "todo", "verify_assumptions", "plan", "dispatch", "dev", "testing", "ai_review", "human_review", "complete"],
  "after_complete": {
    "publish": ["publish", "published"],
    "deploy": ["deploy", "live", "live_auditing"]
  },
  "optional": {
    "planned": true,
    "backburner": { "field": "approved", "equals": "true" },
    "approval": { "field": "approved", "equals": "true" },
    "design_human_review": { "field": "min-approval-requirement", "equals": "none" },
    "human_review": { "field": "review-requirements", "lacks": "human-review" },
    "live_auditing": true
  },
  "from_any": ["blocked", "failed", "superseded", "cancelled"],
  "return_to": { "blocked": "pre-block-column", "failed": "pre-fail-column" },
  "missing_record": "backburner",
  "aliases": { "completed": "complete" }
}
```

Side effects of the transitions:

| Transition | Side effects |
|---|---|
| `backburner → approval` | the approval request is made |
| `approval → design` | approval recorded; design pass begins |
| `design → design_ai_review` | full design written into the TRDD; may 1→N split |
| `design_ai_review → design_human_review` | only when `min-approval-requirement:` is not `none` |
| `design_ai_review\|design_human_review → design` (rejected) | `last-design-revision:` bumped |
| `design_ai_review\|design_human_review → todo` | design accepted |
| `todo → verify_assumptions` | none |
| `verify_assumptions → plan` | nothing in the TRDD is still an assumption |
| `plan → dispatch` | a complete plan exists and its review is done |
| `dispatch → dev` | sets `assignee:` |
| `dev → testing` | signal "code ready for tests" |
| `testing → ai_review` | `last-test-result: pass`; `last-test-at:` set |
| `testing → dev` (failure) | `test-failures:` += 1; post-mortem added |
| `ai_review → dev` (rejected) | the review findings are written into the TRDD |
| `ai_review → human_review` | only when `review-requirements:` includes human-review |
| `ai_review\|human_review → complete` | all reviews passed |
| `complete → publish\|deploy` | release pipeline begins |
| `publish → published` | `published-version:`, `published-at:` set |
| `deploy → live` | `live-since:` set |
| `live → live_auditing` (soak) | optional; only when `soak-duration:` set |
| `<any working> → blocked` | something in `depends-on:` is not completed; the tool sets `blocked-by:` and `pre-block-column:` |
| `blocked → <pre-block-column>` | everything in `depends-on:` is completed; the tool returns it |
| `<any> → failed` | after `attempts >= threshold` or USER decision |
| `<any> → superseded` | `superseded-by:` populated (during a design split) |

### Mutating a TRDD

- **Body** — only the TRDD's `current-owner:` mutates the body.
- **`column:`, `assignee:`** — coordination fields; whoever coordinates
  the board may mutate them regardless of `current-owner:` (standalone:
  the project's Claude; the overlay defines per-title authority).
- **`updated:`** — bump on EVERY mutation, not just status changes.
- **Frontmatter format** — every edit re-runs the greppability invariants
  check (one field per line, flow-style lists, bare kebab-case enums).

For a mechanical repair, preview one card with `{{3P_BIN_DIR}}/trddgrep fix <id> --dry-run` or
`{{3P_BIN_DIR}}/trddgrep fix --path <file> --dry-run`. Once you have reviewed the proposed changes,
repeat the command without `--dry-run` to apply them. The repair command takes
one target and does not apply fixes across the corpus.

### Why a mechanical repair must NOT bump `updated:`

Relocated from the base rule for the corpus floor cap. The kanban board sorts on `updated:`, so
a pass that only fixes format/syntax (no fact changes) and still bumps it would silently
reorder the whole board around cards nobody actually touched.

### Resuming work on a TRDD in a later session

1. Find the id across EVERY scope root (never `ls <glob>` — an unmatched glob passes through
   literally and silently lists the CWD; `-iname`, never `-name` — legacy lowercase ids stay
   permanently valid):

   ```bash
   find design .claude/local/design ~/.claude/3-pillars/design \
     -iname 'TRDD-*-<id8>-*.md'
   ```

2. Read the TRDD top-to-bottom — STATE block FIRST.
3. Verify the STATE block agrees with the frontmatter `column:`. If they
   disagree, the STATE block wins (newer hand-edits beat structured fields).
4. Update the TRDD's frontmatter `column:` field as work progresses. On
   EVERY edit, bump `updated:` to current ISO datetime.
5. When complete (or terminal), keep the TRDD as historical reference.
   Do NOT delete — it's the audit trail mapping a backlog id back to
   the commits that shipped it.

## Folder lifecycle — proposals, tasks, archived (refused is a column)

A TRDD lives in exactly one of three folders, by lifecycle state (there is no `design/refused/` folder: a proposal a judge DECLINED stays in `design/proposals/` with `column: refused`, kept as an audit record, never deleted, editable and re-proposable; owner ruling 2026-09-24, janitor#309):

| Folder | Lifecycle state (`column:`) | Meaning |
|---|---|---|
| `design/proposals/` | `proposal` | Authored, awaiting approval. **NOT** authorized to execute. |
| `design/tasks/` | `planned` (then every downstream `column:`, in the order of the column enum) | Approved/authorized. In the execution pipeline. |
| `design/archived/` | `complete` (only when `release-via: none`/absent) · `completed` · `cancelled` · `superseded` · `published` · `live` | TRDDs that reached a terminal-DONE state — finished, withdrawn, replaced, or SHIPPED. Kept; never deleted. **`published`/`live` archive AS THEMSELVES** — rewriting `published → completed` on archive would destroy the fact that it shipped, so a `complete` TRDD carrying `release-via: publish`/`deploy` is NOT archived yet; it archives once it reaches `published`/`live`. **`failed` is not archived as a matter of routine** — it stays in `design/tasks/` (retryable). A TRDD in ANY column can be archived by a decision to give it up, with `{{3P_BIN_DIR}}/trddgrep archive <id>`; that is definitive (owner rulings 2026-09-24). |

`proposal`, `planned`, `refused`, `cancelled`, `completed`, and
`superseded` are **overlay values of the v2 `column:` field**. `proposal`
precedes `planned`; `planned` is the approved-entry column from which the
owner advances the TRDD through the normal v2 flow (the order of the column enum).

**Lineage rule (which terminal folder?):** the dividing line is *did a
judge decline it?* — **not** *was it ever approved*. Only a DECLINED
proposal gets `column: refused` and stays in `design/proposals/`. Everything else that ends —
completed, cancelled, superseded, published, or live — goes to `design/archived/`,
**whether or not it was ever approved**. A proposal made obsolete by a
newer TRDD is superseded, never refused: nobody judged it, it was
overtaken. It is archived with `approved: false` and
`column: superseded`, which says exactly what happened. Refusing it
would record a decision that no one made.

**Only the author of the NEW TRDD may mark the old one superseded.**
Superseding is a claim that *this* work replaces *that* work, and only
the person making the replacement can honestly make it. So the writer of
`T_new` sets `T_old.column: superseded` and `T_old.superseded-by:
[T_new]`; nobody else may. `created-by:` is what makes the rule
checkable: the editor's identity must equal `T_new.created-by`.

`created-by:` is set once, at creation, and never changes. It is NOT
`current-owner:` (who holds the write-lock right now) and NOT `assignee:`
(who executes). Those two change hands; authorship does not.

**`failed` is NOT terminal and is not archived as a matter of routine.** A failed TRDD stays in
`design/tasks/` with `column: failed`; failure is a *retryable* state —
fix the cause (often via other TRDDs) and retry. Only an explicit
decision to give up archives it, with `{{3P_BIN_DIR}}/trddgrep archive <id>`; it stays
`failed` there, to show that it had failed when it was archived. The same
command archives a TRDD in any other column (owner rulings 2026-09-24).
An archived TRDD is definitive: never retried, never moved back; the same
work done again is a new TRDD.

**An OPEN TRDD is exactly one that lives in `design/tasks/`** —
including `blocked` and `failed`. Keeping the zones accurate is why
every decision (approve / refuse / complete / cancel / supersede)
**`git mv`s** the file into the right zone.

### Who approves (standalone)

In a standalone project there are exactly two levels:

- **Routine, in-scope work** — a DERIVED task (an NPT/EHT of an
  already-approved task), or an independent task fully inside the
  current mandate, reversible and local → the project's Claude authors
  it **directly in `design/tasks/` with `column: planned`** and
  proceeds. No approval wait.
- **Everything else** — new scope, destructive or hard-to-reverse
  changes, releases, budget/credential-touching work, or anything the
  USER should see first → author in `design/proposals/` with
  `column: proposal` and wait for the **USER** to approve or refuse.
  When unsure, propose — conservative beats sorry.

(The ai-maestro overlay generalizes these two levels into a 4-tier
authority ladder with COS/MANAGER routing; it never loosens them.)

**How an approver is written** (TRDD-KLNGG033). `--approver` takes `user`, `main-agent@<project-id>`
or `<agent-name>#<agent-uuid>`. Without it the tool writes `main-agent@<project-id>`, with the
`project-id:` of the PRRD. **A project without a PRRD `project-id:`** uses the name of its project
folder instead, with each run of other characters than letters, digits, `.`, `_` and `-` turned
into one hyphen (`my proj` is `main-agent@my-proj`). `{{3P_BIN_DIR}}/trddgrep env` names it,
and the tool refuses an invented `main-agent@` name (without Git it also accepts the older
`main-agent@design`). Where the folder name yields no such name, pass `--approver`; the tool then
checks only its form. The identity is self-declared: it does not authenticate the caller.

### Creation procedure (authoring a proposal)

A proposal is a normal v2 TRDD that starts at `column: proposal` in
`design/proposals/`: generate identity + timestamps exactly as in
"Authoring a TRDD" above, write a fully **self-contained** body (the
WHY, the exact changes, acceptance criteria, verification steps), end
with an empty `## Approval log` section, and commit it.

### Promotion protocol (approve: `proposal` → `planned`)

1. Edit frontmatter: `column: proposal` → `column: planned`; bump `updated:`.
2. Append to `## Approval log`:
   `- <ISO> — APPROVED by <approver>. <one-line rationale>.`
3. `git mv design/proposals/TRDD-….md design/tasks/TRDD-….md`.
4. Commit (`docs: approve TRDD-<short> → planned`).

### Refusal protocol

Never delete a refused proposal — it is the audit trail.

1. Edit frontmatter: `column: proposal` → `column: refused`; bump `updated:`.
2. Append to `## Approval log`:
   `- <ISO> — REFUSED by <approver>. <one-line reason>.`
3. Leave the file in `design/proposals/` (no move; no `design/refused/` folder exists).
4. Commit (`docs: refuse TRDD-<short> → refused`).

A refused proposal is NOT terminal: it stays OPEN in `design/proposals/`, editable and
re-proposable (`column: refused` back to `column: proposal`, the only column it may move to in
place), until its author archives it (owner ruling 2026-09-24).

### Archival protocol (complete / cancel / supersede / ship)

**`published`/`live` archive AS THEMSELVES — never rewritten to `completed`.**
Rewriting `published → completed` on archive would destroy the fact that the TRDD
actually shipped. So `complete` is terminal (and therefore archive-eligible) ONLY
when `release-via: none` or absent — the internal-TRDD case. When
`release-via: publish`, the archive-eligible terminal is `published`; when
`release-via: deploy`, it is `live`. A `complete` TRDD carrying
`release-via: publish`/`deploy` has landed its code but not yet shipped it, so it is
**NOT** archived — it stays in `design/tasks/` through the `publish`/`deploy` columns
(see "Transitioning a TRDD between columns" above) until it reaches `published`/`live`.

| State | `column:` | When |
|---|---|---|
| **completed** | `completed` | `release-via: none`/absent AND requirements met + shipped |
| **published** | `published` | `release-via: publish` AND users can install the version with this TRDD's work |
| **live** | `live` | `release-via: deploy` AND real traffic reaches this TRDD's code |
| **cancelled** | `cancelled` | the work is **withdrawn** — no longer wanted |
| **superseded** | `superseded` | replaced by other TRDD(s) (record them in `superseded-by:`) |

1. Edit frontmatter: `column:` → the terminal state; bump `updated:`
   (set `superseded-by:` when superseding).
2. Append to `## Approval log`:
   `- <ISO> — <COMPLETED|PUBLISHED|LIVE|CANCELLED|SUPERSEDED> by <approver>. <one-line reason>.`
3. `git mv` the file into `design/archived/` (create the folder if absent).
4. Commit (`docs: archive TRDD-<short> → <state>`).

Use `{{3P_BIN_DIR}}/trddgrep archive <id> --no-stage`, or `{{3P_BIN_DIR}}/trddgrep move <id> <column> --no-stage`
when the move enters `design/archived/`, to leave the Git index unchanged.
The normal approval and completion checks still apply. For a tracked card,
review the old and new paths, then have the caller responsible for staging run
`git add -- <old-path> <new-path>`. Without `--no-stage`, the tool still stages
tracked archives by default.

### Batch approval syntax (the fast review path)

Reviewing proposals one-by-one does not scale. The canonical fast path:

1. **List** — print every pending proposal in `design/proposals/` as a
   numbered one-line table (number, id, title) sorted by `created:`,
   keeping a manifest mapping each number → stable `trdd-id`.
2. **Decide** — the approver replies with:
   - `approved: 4,6,22` — approve **exactly** those numbers; every
     unlisted proposal stays PENDING (`approved:` never refuses by
     omission).
   - `refused: 48,7` — refuse **exactly** those numbers **and APPROVE
     every other proposal in the listing** (the bulk path for when
     approvals outnumber refusals).
   - Both lines together — both are **explicit** lists; everything else
     stays PENDING.
3. Numbers resolve against the most recent listing's manifest (by
   stable `trdd-id`, not array position).

## Migration from v1

v1 TRDDs use `status:` (6 values) and a sparser frontmatter. They keep
working through automatic mapping:

| v1 `status:` | v2 `column:` (mapping) |
|---|---|
| `not-started` | `backburner` (default) — or `todo`/`dispatch` if context indicates |
| `in-progress` | `dev` (default) — or `design`/`testing`/etc. if context indicates |
| `completed` | `complete` (NOT `published`/`live` — those are runtime states beyond v1) |
| `failed` | `failed` |
| `blocked` | `blocked` |
| `superseded` | `superseded` |

Tools do not agree on a v1 card. The graph checks of
`{{3P_BIN_DIR}}/trddgrep lint` read a `status:` with no `column:` as
the mapped column, so a v1 `status: completed` reads as complete there.
The board, `show`, `next`, `roots` and `why` read only `column:`: such
a card shows under NO COLUMN, and a v1 blocker never frees the cards it
blocks in the board or in `next`. The disagreement is tracked as
TRDD-9WWGWN1T. Migrate a v1 card on its next edit (below).

**On next edit** of a v1 TRDD, the agent should:

1. Replace `status:` with `column:` using the table above.
2. Add absent v2 fields where their values are known:
   - `current-owner:`, `assignee:`, `priority:` from context
   - `task-type:` based on what the TRDD does
   - `release-via:` (default `none` — promote to `publish`/`deploy` if it ships)
   - `test-requirements:`, `audit-requirements:`, etc. (default `[]`)
3. Commit as a normal TRDD edit with `chore(trdd): migrate <short> to
   v2 frontmatter` message.

Do NOT auto-migrate v1 TRDDs en masse — incremental migration on next
touch is the right cadence.

## Grep cheat-sheet (extended)

```bash
# Every TRDD's column in one go (UID-prefixed)
grep -H "^column:" design/tasks/*.md

# All currently in-blocked TRDDs (the RED column)
grep -l "^column: blocked$" design/tasks/*.md

# All TRDDs in WORK group (dev/testing/ai_review/human_review)
grep -lE "^column: (dev|testing|ai_review|human_review)$" design/tasks/*.md

# All TRDDs with a specific assignee
grep -l "^assignee: some-agent$" design/tasks/*.md

# All TRDDs that cite PRRD rule 64
grep -lE "^relevant-rules:.*\\b64\\b" design/tasks/*.md

# All TRDDs that cite PRRD rule 64 in body (any version)
grep -rlE "PRRD [GS]64(\\.|\\b)" design/tasks/

# All TRDDs that depend on a specific TRDD (blocked-by: instead of depends-on: = those it still blocks)
grep -l "^depends-on:.*TRDD-K3QX9P2W" design/tasks/*.md

# All TRDDs that landed commit abc1234
grep -l "^implementation-commits:.*abc1234" design/tasks/*.md

# All audit TRDDs whose conclusion is "issue-confirmed"
grep -l "^audit-conclusion: issue-confirmed$" design/tasks/*.md

# All TRDDs whose tests have failed ≥3 times
awk '/^test-failures: [3-9]|^test-failures: [0-9][0-9]/' design/tasks/*.md

# Last 5 TRDDs touched, chronologically (most-recent last)
grep -H "^updated:" design/tasks/*.md | sort -t: -k2 | tail -5

# Every TRDD's title in one shot
grep -H "^title:" design/tasks/*.md

# Find a TRDD by its id (filename glob — case-insensitive on macOS/Windows)
ls design/tasks/TRDD-*-K3QX9P2W-*.md

# Find a TRDD by its id in the frontmatter (-i: lookups are case-insensitive)
grep -li "^trdd-id: K3QX9P2W$" design/tasks/*.md

# Find a TRDD by content keyword
grep -rl "<keyword>" design/tasks/

# All tool TRDDs not yet published
grep -lE "^release-via: publish$" design/tasks/*.md | xargs grep -L "^column: published$"

# All service TRDDs not yet live
grep -lE "^release-via: deploy$" design/tasks/*.md | xargs grep -L "^column: live$"
```

For blocker questions (e.g. "what holds this card up, and through which
chain?" or "which cards hold up the most work?") prefer
`{{3P_BIN_DIR}}/trddgrep why <id>` (the blocker chain of one card) or
`{{3P_BIN_DIR}}/trddgrep roots` (the root blockers, each with how many
cards it holds up) over chained `grep`.

## Why this exists

- **Searchability.** The id in the filename + todo list lets you jump
  from backlog entry to full spec in one grep.
- **Persistence.** `design/tasks/` is git-tracked; survives branch
  switches, clean clones, and `rm -rf docs_dev/`.
- **Reviewability.** PRs that touch a TRDD get reviewed alongside the
  code, catching stale specs before they cause drift.
- **Discoverability.** New contributors (or future you) can see the
  full feature backlog without access to private session notes.
- **Uniqueness.** Date-based filenames collide when multiple specs are
  created the same day; the 8-char id never collides (create-time check).
- **Backtracking** — `implementation-commits:` lets a bug from any time
  trace back to the TRDD that introduced the code.
- **Compliance is greppable.** "Which TRDDs comply with rule 64?" →
  `grep -lE '^relevant-rules:.*\\b64\\b'`. One command, no API.

## Anti-patterns

- **Putting multiple decisions in one TRDD.** Each TRDD is one atomic
  task. If you're tempted to "and also do X" in a TRDD, that's an NPT
  or EHT child, or a separate TRDD entirely.
- **Editing a `completed` / `failed` / `superseded` / `published` /
  `live` TRDD's body.** Those are terminal columns. New work = new TRDD.
  Only `updated:` and (for `superseded`) the `superseded-by:` field may
  be touched.
- **Skipping the STATE block on multi-session TRDDs.** The grep-cheat
  finds your TRDD but the model reading it without the STATE block can
  surface stale facts as if current.
- **Citing rules without their numbers.** "Should follow the
  installation conventions" is unverifiable; "should follow `PRRD G3.1`"
  is checkable.
- **Mutating `column:` without bumping `updated:`.** The kanban view
  relies on `updated:` for "last touched" sorting; stale `updated:` makes
  the board misleading.
- **Marking a TRDD `complete` while its EHTs are open.** EHTs are
  post-conditions; the parent's transition to `complete` must wait.
- **Recording an issue only as a line in the card in work, in chat, in a report or in a
  commit message.** It is not on the board, so nobody can pull it. Mint its card (see
  "Every issue met while working becomes a TRDD").

## Does NOT apply to

Only what is not work: answering a question, reading, reporting a status. Everything else is a
TRDD, however small.

- **A small task** — gets a small TRDD (see "Minimal TRDD (most fields use defaults)"), never an exemption.
- **A scratch file** (a brief for a worker, a batch input, a draft) is temporary and is never the
  record.
- **A scenario test and a report** are files of their own kind; the work that produces them or
  follows from them is a TRDD.
- **An issue** is never one of the exceptions: it gets its TRDD however small it is.
- **Inline code comments / TODOs** — fine where they are. A comment that records an issue carries
  the `TRDD-<id8>` of its TRDD.

## Why the collision check is `find -iname`, and never `ls <glob>`

Relocated from the base rule (2026-08-02) for the corpus floor cap. The base rule keeps the
NORMATIVE form — `find … -iname … | grep -q .`, never `ls <glob>`. This is why each half matters,
which a reader only needs when tempted to "simplify" it:

- **`ls <glob>` instead of `find`.** An unmatched glob is passed through literally, so `ls` lists
  the CWD and exits 0 — the check reports "id taken" for every candidate, and the generate loop
  never terminates. (Same defect class as `~/.claude/rules/never-count-files-with-ls-glob.md`.)
- **`-iname` instead of `-name`.** A case-SENSITIVE check calls a case-FOLDING id free. The write
  then lands on the existing card's path on a case-insensitive filesystem (macOS default, and
  Windows) — a SILENT overwrite of an audit artifact, which is the one file class that cannot
  tolerate one: the record of a decision is destroyed by the record of the next decision.

The `-iname` form is also load-bearing INDEFINITELY, not as a migration aid: legacy lowercase
UUID ids remain permanently valid because they are cited in immutable commit subjects, so
renaming them would destroy the provenance the citation exists to provide. Measured on one live
board: 76% of cards still carried the legacy form.

## Scope routing — the LOCAL/PROJECT/USER model, and why

Relocated from the base rule (2026-08-05) for the corpus floor cap. The base rule keeps the
normative table (root paths, git status) and the decision procedure; this is the WHY behind
two of its choices.

**The LOCAL design root is in-tree** (`<project-root>/.claude/local/design/`, see the 2026-09
move below), so it no longer shares the per-slug `~/.claude/projects/<slug>/` root that LOCAL
*memory* uses.

**The `user` root is what this plugin's `userDesignRoot` (`src/lib/pillar/user-design-root.ts`) resolves**, first
match wins: (a) `PILLARS_USER_DESIGN_DIR` when non-empty, returned even if that directory is absent (an explicit
override); (b) `~/.claude/3-pillars/design/`, where every new USER corpus starts. Nothing in the
resolver creates a directory (`{{3P_BIN_DIR}}/prrdgrep init --scope user` creates the rung (b) root). Other tools (the
ai-maestro-janitor detectors, an older trddgrep on PATH) may resolve USER differently until they converge.

**The folder of an agent group** (owner, 2026-09-12): `~/.claude/cross-projects-coordination/<GROUP>/design/`, of USER scope, because a
group works on many projects. `<GROUP>` is the name under which the MANAGER of an AI Maestro server registered it, and there is no default.
Each group has a repository of its own that carries only this folder. It is created and managed only inside the AI Maestro harness; an agent
outside it, and one that is not registered in that group, may neither read nor write it. `trddgrep`, `prrdgrep`, `specgrep`, `kanbangrep`
and the realtime kanban page refuse such a folder for every caller: a variable of the environment proves nothing, since the caller sets it, and
no server can vouch for a member to these tools yet. That is a refusal by the tools. The files on the disk can still be opened by another
program, so an agent has to keep to the rule by itself.

**Why `UNSURE → LOCAL`, not PROJECT:** a leaked machine-private TRDD is already pushed — the
damage is done the moment it's committed. Promoting a LOCAL TRDD to PROJECT later is a
deliberate, cheap act (copy + commit); the reverse (a private TRDD already in git history) is
not undoable by a `git rm`. That asymmetry is why the default leans LOCAL.

**Why LOCAL/USER need no `.gitignore` entry:** LOCAL's `.claude/**` coverage already ignores it
in every project that follows this repo's own gitignore convention; USER lives outside any repo.

**LOCAL by name, 2026-11-28 (TRDD-HTWXJ3HD; USER: "if any of the two conditions are met (in the path or with the suffix) the TRDD is to be treated as local scope"):**
a card is LOCAL when it lies in a LOCAL root OR its file name ends in `_localscope.md`. Every LOCAL card name
ends in `_localscope.md`, so one ignore line covers a LOCAL card kept in a project `design/`:
`**/design/**/*_localscope.md`. `{{3P_BIN_DIR}}/trddgrep new --local` mints such a card (scope `local`, no `project-id`); it and
`{{3P_BIN_DIR}}/prrdgrep init` append the line to the git-root `.gitignore` first and check it with `git check-ignore`; `new --local`
is refused, nothing written, if git still would not ignore the card. An ignore rule cannot untrack a file that is
already committed: such a card is reported, not repaired. The slug of a suffixed card is read without the suffix.
Three lint codes judge each card by its own scope:

- `LOCAL-SUFFIX-MISSING` — a card in a LOCAL root whose name lacks `_localscope.md` (a project card that declares `scope: local` without it gets SCOPE-CONTRADICTS-PATH). `fix` renames it.
- `LOCAL-CARD-TRACKED` — a `_localscope.md` card that git tracks (warn). Untrack it by hand with `git rm --cached`; `fix` does not.
- `PROJECT-CITES-LOCAL` — a PROJECT card citing a `_localscope.md` card in the same corpus (`depends-on`, `blocked-by`, `npt`, `eht`, `parent-trdd`, `supersedes`, `superseded-by`). Drop the reference or make the cited card PROJECT; `fix` does not.

**LOCAL's root moved in-tree, 2026-09 (TRDD-WY198OIP, owner directive ai-maestro#163, janitor issue #303):** it was
previously `~/.claude/projects/<slug>/design/`, OUTSIDE the repo, which split-brained against
ai-maestro's own pillar resolver (`corpusRootFor` in `lib/pillar/kinds.ts`) that already
resolved LOCAL to `<project-root>/.claude/local/design/` (this plugin's copy: `corpusRootFor` in
`src/lib/pillar/kinds.ts`). The janitor now agrees with the resolver. An ai-maestro-janitor
SessionStart hook migrated any pre-existing old-root corpus into the new one once, refusing the
move when the target isn't actually gitignored, rather than silently creating the leak it exists
to prevent. No such hook ships with this plugin: move an old-root corpus by hand, and only after
the new root is gitignored.

## Why "archive AS ITSELF" (3P-ZON-05) — no rename on the way into `design/archived/`

Relocated from the base rule for the corpus floor cap. 3-pillars spec 2.0.0 amended 3P-ZON-05 on
2026-08-18 to admit `complete` (alongside `completed|cancelled|superseded|published|live`) to the
set that is archived as a matter of routine: the previous complete→completed rename on archival was a dual-write,
measured drifting 232 times fleet-wide. The fix moved the RULE (accept `complete` as terminal
too), not the cards (no mass rename).

## The janitor#139 carve-out — deleting a false pipeline-state line from a terminal TRDD

Relocated from the base rule (2026-08-05) for the corpus floor cap. The base rule keeps the
normative clause (what MAY be removed, and how narrowly); this is the worked example + why the
carve-out is scoped so tightly.

The v1→v2 migration (see "Migration from v1" above) could leave a terminal TRDD with a body
line that duplicates the pipeline state in prose — e.g. `column: complete` in frontmatter
alongside a body line reading `**Status:** Not started`. That body line is v1→v2 residue, not
part of the historical record the "terminal columns are frozen" rule protects: it is a FALSE
claim about the TRDD's own state, verifiably contradicted by the machine-readable `column:`
field sitting right next to it. Deleting it removes a false claim ABOUT history; it does not
rewrite history (janitor#139 ASK 2).

**The carve-out is narrow on purpose.** It authorizes deleting ONLY a line that is
MACHINE-VERIFIABLY contradicted by `column:` — never a line that merely disagrees in wording,
adds context, or cannot be mechanically proven false. A dated "Implemented" note that
semantically agrees with a terminal `column:` stays untouched even if its wording is loose;
only a line a script could flag as a contradiction qualifies.

## Cross-project scope discriminators — rationale

Relocated from the base rule (2026-08-05) for the corpus floor cap. The base rule keeps the
field definitions and the SHOULD/MUST NOT rules; this is the WHY.

These three fields are **additive and backward-compatible** (janitor#103): their absence is
today's exact behavior, and they are lint targets enforced incrementally on next-touch — never
a mass rewrite of the existing corpus.

`host-id:` may be implicit from the host-only store itself (a `scope: user` TRDD already lives
under exactly one host's plugin-DATA dir) — the field exists to make that fact greppable when a
`user`-scope TRDD is ever copied or compared across machines, where the implicit host identity
would otherwise be lost.

This mirrors the memory system's LOCAL/PROJECT/USER taxonomy: a kanban is a QUERY over the
TRDD corpus filtered on these fields (`local`+`created-by`, `project`+`project-id`,
`user`+`host-id`), never a second store.
