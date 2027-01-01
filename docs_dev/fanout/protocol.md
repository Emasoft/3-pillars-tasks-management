# Card protocol for subagents (dogfood of TRDD-8JXC8AJL, 2026-11-19)

Scratch copy for workers. The owning card for the assignment policy is TRDD-8JXC8AJL.
R = <workspace>/3-pillars-tasks-management. Corpus: R/design (always pass --design-dir R/design).

## Default model and effort per column (USER order of 2026-11-19, quoted on TRDD-8JXC8AJL)
| columns | who | model, effort |
|---|---|---|
| todo (elaborate requirements) | main agent | xhigh |
| reading or writing TRDDs and specs | main agent | - |
| verify_assumptions, research, measure, spikes | subagent | haiku, medium |
| design, plan, dispatch (orchestrate) | main agent | high |
| dev (implementation, code writing) | subagent | haiku, high |
| testing | subagent | haiku, medium |
| failed, test results, eval, debugging | subagent | opus, high |
| design_ai_review, ai_review (reviewing) | main agent | xhigh |
| task-type security | main agent | max |
| publish, deploy, CI, chores | subagent | haiku, medium |
A MANAGER or CHIEF-OF-STAFF of an identity system, when one is present, decides first; none is present here.

## Steps for a worker given ONE card
1. Read the card whole: tldr body "<card>" --from 1 --to "$(grep -ac "" "<card>")" -f text. Find it with find R/design -type f -iname "*-<ID>-*.md". Read the files it names (tldr).
2. Move it to your column with trddgrep move, one hop at a time if the tool refuses a jump (todo, verify_assumptions, plan, dispatch, dev), each with --approver main-agent@3-pillars-tasks-management and --reason "dispatched by the main agent to <agent type>, <model> <effort>". If a move is refused, report the refusal verbatim and continue the work without it.
3. Work ONLY on the files your prompt allows. If the card needs a design choice, a USER decision, code that does not exist, or a file outside your set: append the question to the card (step 5) and stop with [BLOCKED]. Never guess a requirement.
4. Tests: run only single test files (node --test R/tests/<file>.test.mjs), never npm test or the whole suite. Never write R/dist/ and never run npm run build: build into a scratch folder if a test needs the bundle (scripts/build-options.mjs takes an outdir; tests honour PRRDGREP_BIN / their own *_BIN variable where present), or test the source with node --experimental-strip-types. Write each new test so it fails on the code before your change, and show that it does.
5. Record on the card through trddgrep only: append <ID> "Results (2026-11-19)" "<line>" (add --create the first time); tick a box with check-box <ID> <n> only when you have the evidence. Each line says what was done, the command and its result, and what is not verified.
6. When every box you can meet is met and its test passes, move the card to testing (reason: "<n> boxes met; single test files pass"). Never move a card past testing: review, commit and close belong to the main agent.
7. No git write of any kind (no add, commit, stash, checkout, reset). No push. No file outside R except your scratch.

## Tools (mandatory)
- read and locate: tldr (structure, body --from/--to, slice, references, impact); jgrep to locate code by what it does; grep only for an exact known string.
- triage of many items: node ~/.claude/skills/quicksilver/scripts/qs.mjs, never on files of this repo (they stay local).
- every file write: fastedit (edit/insert/replace by symbol; create for new files); then fastedit diff <file>. Never Edit/Write tools, sed -i, heredocs or redirects into a tracked file.
- cards: trddgrep only.

## Reporting rules
- FINAL report (succinct, nothing private): R/reports_dev/<your agent type>/<YYYYMMDD_HHMMSS+-HHMM>-<ID>.md (date +%Y%m%d_%H%M%S%z): files changed, tests with fail-before and pass results, card writes, what is not verified. Scratch only in R/reports_dev/<your agent type>/ or another *_dev folder.
- Return ONLY: "[DONE/FAILED/BLOCKED] <ID> - <one-line result>. Report: <filepath>". Max 2 lines.
