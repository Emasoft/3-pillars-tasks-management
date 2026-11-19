---
trdd-id: B3Y50GQ6
title: devDependencies left without an importer after the dead ai-maestro modules were removed
column: complete
status: archived
created: 2026-11-18T21:02:55+0100
updated: 2026-11-19T19:04:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T21:02:55+0100
implementation-commits: [9482da4]
---

# devDependencies left without an importer after the dead ai-maestro modules were removed

## Issue
TRDD-FIZ2IRFV removed 28 dead src modules (2026-11-18). By its worker (report `reports_dev/sonnet-worker/20261118_205524+0100-FIZ2IRFV-dead-modules.md`), a grep of code files for `argon2`, `bcryptjs`, `fast-json-patch` and the `uuid` package now finds only comments and the FORBIDDEN lists in `src/lib/trdd-archivable-states.ts` line 4 and `tests/bundle-no-aimaestro-stack.test.mjs` lines 33-38; a name built at run time was not ruled out. All four are devDependencies in `package.json`. `scripts/ensure-deps.sh` runs `npm ci --omit=dev`, which fails when `package.json` and the lock disagree, so the lock must change in the same commit.
## Task
Confirm each of the four has no importer, remove the unused ones from `package.json` and regenerate `package-lock.json`, then run `npm ci --omit=dev` on a copy of the tree and the build.
## Acceptance
- [x] The unused devDependencies are gone, the lock matches, `npm ci --omit=dev` succeeds on a copy, and the build output is unchanged.

## Approval log

- 2026-11-18T21:02:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T18:54:21+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T18:54:22+0100 — column → plan by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T18:54:23+0100 — column → dispatch by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T18:54:24+0100 — column → dev by main-agent@3-pillars-tasks-management. dispatched by the main agent to fast-worker, haiku medium
- 2026-11-19T18:54:45+0100 — column → testing by main-agent@3-pillars-tasks-management. 1 boxes met; npm ci --omit=dev, npm ci, build and cmp of dist pass on a copy
- 2026-11-19T19:04:40+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main-agent review: diff and Results read, acceptance box met by 9482da4
- 2026-11-19T19:04:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. implemented in 9482da4; acceptance met.

## Results (2026-11-19)

fast-worker: importer search (grep -rnE "argon2|bcryptjs|fast-json-patch|uuid" over src scripts tests hooks bin): no import, require or dynamic import of any of the four. Hits only src/lib/trdd-archivable-states.ts:4 (comment), tests/bundle-no-aimaestro-stack.test.mjs:36 (comment), :38 and :41 (FORBIDDEN lists, string literals); every uuid hit is the word in comments, types or test data, never the package. Non-literal import()/require() scan: only scripts/ensure-dev-binding.sh:13 and scripts/find-node.sh:32 (better-sqlite3). src/lib/argon2.ts no longer exists. Not searched: skills/, commands/, rules/.
fast-worker: package.json devDependencies argon2, bcryptjs, fast-json-patch, uuid removed (fastedit diff: only those 4 lines). Lock regenerated with npm --prefix R install --package-lock-only --ignore-scripts (exit 0); git diff --stat: package-lock.json 182 lines changed, package.json 6; 2 insertions, 186 deletions; removed lock entries: argon2, bcryptjs, fast-json-patch, uuid and their transitive @epic-web/invariant, @phc/format, cross-env, cross-spawn, isexe, node-addon-api, node-gyp-build, path-key, shebang-command, shebang-regex, which. R/node_modules not touched.
fast-worker: copy at reports_dev/fast-worker/deps-copy (package*.json, tsconfig.json, scripts/, src/, .claude-plugin/plugin.json): npm ci --omit=dev exit 0 (38 packages); npm ci exit 0 (55 packages); node scripts/build.mjs exit 0; cmp vs R/dist: card-graph.mjs, prrdgrep.mjs, specgrep.mjs, trddgrep.mjs all identical. Not verified: no test suite run; not committed.
fast-worker (review follow-up): (a) extra search of scripts_dev tests_dev builds_dev docs_dev .github skills commands rules .claude-plugin package.json for argon2|bcryptjs|fast-json-patch|cross-env|uuid package: hits only in .jsonl/.md/.txt data and card copies, no code file; package.json scripts and .github: none. (b) R/dist is tracked and equals a build of the WORKING tree (src/lib/trdd-body.ts, scripts/uninstall-rules.mjs uncommitted), so the first cmp mixed two variables. Isolated test: HEAD src (git archive) built with old deps (R/node_modules) vs new-lock deps (copy): all 4 bundles identical after normalizing the node_modules path prefix in module-name comments/keys. (c) R/node_modules untouched is INFERRED from --package-lock-only plus node_modules/argon2 still present; the stat before/after check failed to run. (d) A package name built at run time is still not ruled out.
fast-worker CORRECTION to the follow-up line: "the first cmp mixed two variables" was wrong. R/dist (tracked, unmodified) is byte-identical to the working-tree copy build AND, after normalizing node_modules path strings, to a HEAD-src build; the uncommitted src/lib/trdd-body.ts edits do not change any bundle. The first cmp (working src + new-lock npm ci vs R/dist) stays the valid like-for-like evidence. The HEAD old-vs-new comparison used R/node_modules, not an npm ci of the old lock, and is not separate evidence. Wider-search code-extension hits: only 2 ".ts:" matches, both inside .md card copies under tests_dev; .github does not exist.
