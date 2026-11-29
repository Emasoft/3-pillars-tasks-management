---
trdd-id: OHT6VNEM
title: The unbuilt better-sqlite3 that Claude Code installs into the cache shadowed the copy built in the plugin data folder
column: testing
status: tasked
created: 2026-11-29T04:36:38+0100
updated: 2026-11-29T04:40:47+0100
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
approval-datetime: 2026-11-29T04:36:38+0100
implementation-commits: [d6a042c, 73716cc]
---

# The unbuilt better-sqlite3 that Claude Code installs into the cache shadowed the copy built in the plugin data folder

Found on 2026-11-29 while checking TRDD-TC6JUP7D on the installed 0.2.3. The loader resolved better-sqlite3 next to the bundle, so the unbuilt copy that Claude Code's automatic install puts in the cache always won over the copy the setup mod builds in CLAUDE_PLUGIN_DATA, and the index never worked from a marketplace install.

## Approval log

- 2026-11-29T04:36:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T04:37:08+0100 — column → testing. fix and tests committed; waiting on the 0.2.4 publish and install check.
- 2026-11-29T04:40:00+0100 — history note by main-agent@3-pillars-tasks-management: the development happened under TRDD-TC6JUP7D (d6a042c, 73716cc) while that card was in dev; this card was split off afterwards, which is why it went from todo straight to testing.

## Acceptance

- [x] The loader loads better-sqlite3 only from the plugin data folder named by the launchers, with tests (d6a042c, 73716cc)
- [ ] npm test, the CI matrix and publish.py --gate pass on the release that ships it
- [ ] A fresh install of 0.2.4 answers from its index with no 'better-sqlite3 is unavailable' warning, after a session start has let the setup mod build the data folder, in a session whose config folder is a scratch copy

## Notes

2026-11-29: Defect measured on the installed 0.2.3: require.resolve from the installed bin/lib/trddgrep.mjs gave the cache copy (installed with --ignore-scripts, no build/); the installed trddgrep printed "better-sqlite3 is unavailable (Could not locate the bindings file. Tried:)" and fell back to the corpus walk. Cause: createRequire(import.meta.url), and Node searches parent node_modules before NODE_PATH.
2026-11-29: Fix d6a042c: the launchers (bash and node entries) export THREEP_DEPS_DIR=<data folder>, or unset it when there is none; the loader resolves only inside <data folder>/node_modules and never falls back to the cache copy. d6a042c shipped without tests; they landed in 73716cc (tests/sqlite-data-dir.test.mjs, 11 tests), which also makes the not-installed message name the data folder.
2026-11-29: CORRECTION to the message of 73716cc: it says all 11 tests have their own HOME and TMPDIR; only the five loader tests (runBundle) set TMPDIR, the six launcher tests set HOME only.
2026-11-29: Known limits: running node bin/lib/trddgrep.mjs directly from an installed copy, without a launcher, still resolves the cache copy; the new tests are POSIX-only and skip on Windows, so the fix has no Windows test coverage.
2026-11-29: How box 3 is checked: install 0.2.4 with CLAUDE_CONFIG_DIR set to a scratch folder (marketplace add + plugin install need no login), then start one session there. The setup mod runs from the session-start hook, before any model call, so it builds <scratch>/plugins/data/3-pillars-tasks-management-emasoft-plugins even if the session then cannot sign in. Then run the installed bin/trddgrep. Tell the failure kinds apart by the text: 'not installed in the plugin data folder' means the setup mod did not finish (network, Node 22-26, or the hook's time budget); 'Could not locate the bindings file' would mean the shadowing defect is back.
