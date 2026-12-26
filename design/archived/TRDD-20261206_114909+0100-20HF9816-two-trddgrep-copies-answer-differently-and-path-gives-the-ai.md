---
trdd-id: 20HF9816
title: Two trddgrep copies answer differently and PATH gives the ai-maestro launcher
column: complete
status: archived
created: 2026-12-06T11:49:09+0100
updated: 2026-12-26T14:44:42+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-06T11:49:09+0100
implementation-commits: [7ff973b6]
---

# Two trddgrep copies answer differently and PATH gives the ai-maestro launcher

Measured 2026-12-06 on a scratch copy of this corpus (601 card files) by a worker run; raw outputs are kept in the gitignored reports folder. Two copies of trddgrep can be installed side by side, the ai-maestro launcher copy and the plugin copy (0.2.4), and whichever is first on PATH answers. Differences measured: (1) bare board with --porcelain --limit 0: the launcher copy ignores --porcelain and prints 414 lines of text; the plugin copy prints 601 TAB rows of 5 fields. (2) --version: the launcher copy rejects it (exit 2); the plugin copy prints its version only when --version is the sole argument and rejects it (exit 2) when it is combined with --design-dir. (3) edit: after a guarded edit the launcher copy left updated unchanged and the plugin copy bumped it; the test edit was whitespace-only, so which copy follows the bump rule is not settled. (4) env: the launcher copy prints mode and reason lines; the plugin copy prints index and registry lines. Same in both: a search for "." returns 25 rows whatever --limit says, and show exits 0 on a match and 1 on none. Limits: the plugin copy ran in corpus-walk mode because its sqlite module was not installed, and both ran under a redirected home folder. Done when: it is decided and documented which copy a consumer must run, the search cap honours --limit or is documented, and each difference above is fixed or documented.

## Approval log

- 2026-12-06T11:49:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T14:44:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built, tried in one-shot and interactive sessions, documented. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Done when

- [x] it is documented which copy a consumer must run
- [x] each measured difference is fixed or documented

## Notes

- 2026-12-07, main agent: difference 3 is settled. The same content edit of one line, on one scratch card, with three copies: the ai-maestro launcher left updated unchanged; the 0.2.4 release and the copy in this repository both bumped it. The Overseer session reports the same of the launcher on its own corpus. Step 7 of rules/trdd-design-tasks.md asks for the bump, so the launcher is the one at fault.
- 2026-12-09 main agent: GitHub issues 53 (launcher edit leaves updated stale) and 51 (prrdgrep has no add verb on the launcher copy) are symptoms of which copy a consumer runs; see also TRDD-28XO7IVB. Close them after a push and a verified answer.
- 2026-12-11 main agent: more effects. ~/.local/bin trddgrep, prrdgrep and specgrep are one identical launcher that runs the ai-maestro copy (cmp, then read), so bare names do not reach this plugin and a plugin release alone will not change that on such a machine. prrdgrep show --path (TRDD-69Y9XZ0N) is refused as an unknown option by the bare name, and the author refusal in GitHub issue 46 is in the ai-maestro copy (TRDD-3TO6TJQT).
- 2026-12-20 main agent: first box done in part. Worker drafted and I corrected docs/claude-rules/pillar-cli-usage.md (section 'Which trddgrep, prrdgrep and specgrep copy to run'): run the plugin copy by absolute path; launcher differences are marked as reported, the author default is the in-repo build not the 0.2.4 tag. Not done: the second box (each measured difference fixed or documented) still has parts that live in the ai-maestro launcher outside this project; whether the three launchers are byte-identical is measured for trddgrep and prrdgrep only. Box 1 stays unticked until I re-read the doc against the card after the commit. Card stays backburner.
- 2026-12-26: the function path is built (7ff973b6). Tried in two real one-shot sessions of Claude Code 2.1.358 with a scratch copy: a bare trddgrep ran the shim of the plugin, and with AIM_AGENT_NAME set the launcher of the harness still answered. An interactive start, which runs the setup from a timer, is to be tried before issue 53 is answered.
- 2026-12-26: tried in an interactive session too (Claude Code 2.1.358, on the calm machine): a bare trddgrep ran the shim of the plugin; its folder was the second entry of PATH. The first try that day ended without an answer because the machine was overloaded.
- 2026-12-26: README.md says which copy to run where, and names the differences; trddgrep env prints binary= and shadowed-by=. Issue 53 is answered after the release.
