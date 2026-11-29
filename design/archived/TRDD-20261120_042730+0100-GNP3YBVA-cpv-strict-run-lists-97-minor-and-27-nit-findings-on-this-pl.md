---
trdd-id: GNP3YBVA
title: CPV strict run lists 97 MINOR and 27 NIT findings on this plugin which block the publish
column: complete
status: archived
created: 2026-11-20T04:27:30+0100
updated: 2026-11-29T03:30:07+0100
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
approval-datetime: 2026-11-20T04:27:30+0100
---

# CPV strict run lists 97 MINOR and 27 NIT findings on this plugin which block the publish

## Issue
The CPV 5.23.2 run reports_dev/cpv-agent/gate12-scratch/r-after-release.txt (remote_validation.py plugin --strict, 2026-11-20) ends with SUMMARY: CRITICAL=1 MAJOR=8 MINOR=97 NIT=27 WARNING=14. CPV's own comments say both levels block --strict: the RC-6 comment in cpv_validation_common.scan_file_for_absolute_paths says "a MINOR blocks `--strict` (exit 3)", and the #101 sentinel block of cpv_skillaudit_native says a NIT "blocks `--strict`". TRDD-VA8SPL2P, TRDD-P2NBEZXD and TRDD-Q6SYYE86 cover only the CRITICAL and MAJOR lines, so the publish (TRDD-P3A58658) stays blocked after they close.
## Task
Read every MINOR and NIT line of that run whole, group them by rule, and decide each group: fix a real defect, or report a CPV false positive. Confirm the exit rule of --strict from the CPV source first.
## Acceptance
- [x] The --strict exit rule for MINOR and NIT is confirmed from CPV source, with file and line.
- [x] Every MINOR and NIT line is listed by rule with a decision, and a CPV --strict run reports no MINOR or NIT finding that this plugin can fix.

## Approval log

- 2026-11-20T04:27:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T04:40:46+0100 — column → dev by main-agent@3-pillars-tasks-management. box 1 met; fixes dispatched.
- 2026-11-29T03:30:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. CPV v5.32.1 --strict: MINOR=0 NIT=0; every group of the Design list decided or settled.

## Notes

2026-11-20 main agent, exit rule read in CPV 5.23.2 source: constants cpv_validation_common.py:226-230 (OK 0, CRITICAL 1, MAJOR 2, MINOR 3, NIT 4); exit_code 6415-6428 returns CRITICAL, then MAJOR, then MINOR, with or without --strict; exit_code_strict 6430-6440 adds NIT (4) only when nothing higher is present; validate_plugin.py:9939-9941 picks exit_code_strict under --strict. So a MINOR fails every run, a NIT fails only --strict, WARNING never. Triage: reports_dev/fast-worker/gnp3/20261120_043321+0100-gnp3-triage.md.
2026-11-20 main-agent worker: N7 (SN2U1GIM), N8 (QOTJU5XU, N1WOZXB3, SODNXZNY, 4CMN5E0B, 4JWNJQEE, WYTB5TM5, DLD9SKY0), N9 (WYTB5TM5) and N10 (8JXC8AJL) are fixed, with --no-bump; the verbatim USER quotes of WYTB5TM5 and 8JXC8AJL are fenced as text, bytes unchanged. N5 (final newline of design/specs/kanbangrep/3p-cpy-checklist.md) and N6 (7th cell, line 37 of design/specs/kanbangrep/trddgrep-refusal-formats.md) are NOT fixed: specgrep edit --path refused them ('is not a spec document under' the corpus; 'no spec records under design/specs').
2026-11-20 main-agent worker, SUPERSEDES the line above on N5 and N6: both were fixed afterwards with fastedit (N5: final newline added to 3p-cpy-checklist.md; N6: trailing empty cell dropped from line 37 of trddgrep-refusal-formats.md), because specgrep lists no records under design/specs. markdownlint with the rules MD004, MD005, MD012, MD027, MD047, MD056 reports 0 errors on the 11 files.
2026-11-20 main agent: CPV 5.23.2 --strict on a bare clone of 649a7b9 (reports_dev/fast-worker/cpv-strict-0530/20261120_053006+0100-report.md): exit 2, CRITICAL=0 MAJOR=6 MINOR=85 NIT=6 WARNING=12 (02:53 run: 1/8/97/27/14). MAJOR: ENV_RECON scripts/find-node.sh:33 (CPV false positive 2 of TRDD-IYUI457P); eslint did not load because the bare clone has no node_modules (to rerun on the real tree); RC-BUILD-OUTPUT-SHIPS-SOURCE (TRDD-1Y9H7QW3); 3 absolute-path lines in the body of TRDD-Q6SYYE86 (reworded). MINOR: REGEX_DOS x2 (TRDD-FUPWC09X); 81 relative imports read as absolute (false positive 4 of TRDD-IYUI457P); no pre-push hook and no workflow (M6, M7). NIT: MD012 x3 in TRDD-P3A58658 and MD028 at line 4 of three rules files (fixed per markdownlint-cli2 only; no CPV run). SECURITY GATE B prints in the 05:30 run (run.txt lines 245-253): it says it blocks validity and that it cannot be passed by relaxing --strict; lines 287-288 call its own warning informational while stating the verdict is INVALID.
2026-11-20 main agent: CPV 5.23.2 --strict on a clone of a9e83db with node_modules (reports/fast-worker/20261120_055701+0100-cpv-strict-0600.md): exit 2, CRITICAL=0 MAJOR=2 MINOR=85 NIT=0 WARNING=13. Gone: MD012, MD028, eslint, not-executable, the TRDD-Q6SYYE86 paths. MAJOR: ENV_RECON scripts/find-node.sh:33 (TRDD-IYUI457P item 2), RC-BUILD-OUTPUT-SHIPS-SOURCE (TRDD-1Y9H7QW3). MINOR: REGEX_DOS x2 (TRDD-FUPWC09X), 81 absolute-path lines in dist/trddgrep.mjs and src/scripts/*.mjs, no pre-push hook, no workflow file. run.txt names no file under node_modules. CPV prunes a SKIP_DIRS name (node_modules, dist and others, cpv_validation_common.py:1517) only when git proves the directory holds no tracked content (validate_no_absolute_paths, the comment above its walker, read by the main session): the untracked node_modules is pruned, and the tracked dist/ is scanned. The worker ran CPV twice, the first time without node_modules, and that output is lost; which warning was added between its two runs is not known. Against the 05:30 run the one added WARNING is ".gitignore missing coverage for: Linter/type checker caches". validate_gitignore (validate_plugin.py) raises a category only when its artifact exists in the scanned tree, so the 06:00 clone held a .mypy_cache, .ruff_cache or .pytest_cache folder that the 05:30 clone did not. A likely source, not verified: CPV runs `ruff check` and `mypy` itself (cpvppc/adapters/python_uv.py lines 72-74), which write .ruff_cache and .mypy_cache, and the worker ran CPV twice in that clone, so its first run may have made the folder that the second run found. The committed .gitignore last changed in 0d8bcc0, and this checkout holds all three folders. Adding the three lines waits on the USER answer about the uncommitted .gitignore lines. reports/ is gitignored in this repo (TRDD-BQ2Y2NNT), so the cited reports exist on this machine only.
2026-11-28 main agent DECISION on M5: .gitignore gets `.claude/*` and `!.claude/project/` rather than a bare `.claude/`, because a bare ignore would also hide PROJECT-scope memory under .claude/project/memory, which the memory rules keep tracked; CPV is asked whether its MINOR accepts the negated form. The linter caches .mypy_cache/, .ruff_cache/ and .pytest_cache/ are added too. Done in the .gitignore increment, after the dist/ to bin/lib move commits; then a fresh CPV strict run re-lists every MINOR and NIT.
2026-11-28 main agent: M5 revised; this supersedes the M5 decision on the line above. .gitignore ignores /.claude/ whole, because git ls-files .claude lists 0 files and CPV's gitignore check (validate_gitignore in CPV scripts/validate_plugin.py) skips the .claude category only when tracked content exists under .claude/; the commit that first adds .claude/project/memory/ switches to /.claude/* plus !/.claude/project/.
2026-11-29 main agent: CPV v5.32.1 plugin-mode --strict on 4c51e35 reports CRITICAL=0 MAJOR=0 MINOR=0 NIT=0 (WARNING=17), and the release v0.2.3 passed the same gate; box 2's per-rule decision list was not re-checked in this session, so the box stays open.
2026-11-29 main agent, closing: box 2 is met as follows. The Design list groups every MINOR and NIT by rule (M1-M7, N1-N10) with a decision; the open ones are settled by later facts: M1 REGEX_DOS rows were CPV false positives fixed in CPV 5.32.1 (TRDD-AQMC71MF); M6 and M7 are satisfied by the canonical pipeline (git-hooks/pre-push, .github/workflows/ci.yml) that shipped v0.2.3 with green CI; N1-N4 (demoted skillaudit NITs) are no longer reported. CPV v5.32.1 plugin-mode --strict reports MINOR=0 NIT=0 on 4c51e35 and on the release commit's gate.

## Design (2026-11-20, main agent)

- M1 REGEX_DOS (scripts/install-rules.mjs:47, src/lib/pillar/kinds.ts:327): analyse each; a super-linear pattern is rewritten, a linear one is reported to CPV.
- M2 shellcheck SC1091 (6 shell files): shellcheck source directives, no disable.
- M3 hook script not executable: stale, fixed in b5c6abc.
- M4 absolute path: the 81 relative-import lines are CPV false positive 4 of TRDD-IYUI457P; the 4 bare-directory lines in prose are reworded.
- M5 .gitignore lacks .claude/: to decide; the working-tree .gitignore holds uncommitted lines that are not this plugin's to commit.
- M6 no pre-push hook, M7 no CI workflow: expected from the CPV canonical pipeline of the TRDD-P3A58658 publish; to verify after it.
- N1-N4 demoted skillaudit NITs on prose: decide per line after reading CPV's documented consent route for demoted findings.
- N5-N10 markdownlint in design files: fixed 2026-11-20 (format only; verbatim USER quotes in WYTB5TM5 and 8JXC8AJL fenced, their bytes unchanged; N5 and N6 by fastedit because specgrep lists no records under design/specs).
