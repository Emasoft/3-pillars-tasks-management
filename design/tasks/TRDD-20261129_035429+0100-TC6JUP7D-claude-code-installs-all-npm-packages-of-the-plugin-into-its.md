---
trdd-id: TC6JUP7D
title: Claude Code installs all npm packages of the plugin into its cache, dev tools included
column: backburner
status: tasked
created: 2026-11-29T03:54:29+0100
updated: 2026-11-29T04:56:18+0100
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
approval-datetime: 2026-11-29T03:54:29+0100
implementation-commits: []
unblock-when: []
---

# Claude Code installs all npm packages of the plugin into its cache, dev tools included

## Task

On 2026-11-29 claude plugin install 3-pillars-tasks-management@emasoft-plugins (v0.2.3, scope local) put a 71 MB node_modules into the cache copy (~/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.2.3/node_modules), holding the devDependencies eslint, typescript, esbuild, gray-matter and js-yaml as well as better-sqlite3. By the Claude Code docs (plugins/loading.md, Node.js package dependencies), Claude Code runs this install whenever the plugin root holds package.json plus a supported lockfile; it uses --ignore-scripts, so better-sqlite3's native module is not built there, and it cannot be turned off. That conflicts with the USER ruling on TRDD-P0F9IGRW that reinstallable libraries are not shipped and live in CLAUDE_PLUGIN_DATA, which the setup mod already fills. Decide how the root manifests stop triggering it (for example moving the dev manifests out of the plugin root, as scripts/build-deps/ already does for the build), without breaking npm test, CI and the setup mod's deps step.

## Acceptance

- [ ] A fresh claude plugin install of the next release leaves no node_modules in the cache copy, or only runtime packages, and the setup mod still installs better-sqlite3 into CLAUDE_PLUGIN_DATA
- [ ] npm test, the CI matrix and publish.py --gate pass on the release that moves the manifests

## Approval log

- 2026-11-29T03:54:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T04:26:30+0100 — column → dev by main-agent@3-pillars-tasks-management. fix committed in d6a042c and 73716cc; box 1 waits on the 0.2.4 install check.
- 2026-11-29T04:41:50+0100 — column → todo. the dev move was premature: nothing is in progress; the shadowing fix moved to TRDD-OHT6VNEM.
- 2026-11-29T04:56:08+0100 — column → backburner. waits on the USER decision about moving package.json and the lockfile out of the plugin root; backburner so that next does not pull it before the USER answers.

## Notes

2026-11-29: USER, verbatim: "its correct. the dependencies must be installed by claude code. but i think that there should be a way to configure the dependencies to be installed in the CLAUDE_PLUGIN_DATA folder."
2026-11-29: Docs checked (plugins/loading.md, Node.js package dependencies): the automatic install always writes into the cached version folder; "You can't turn the automatic install off. No setting or environment variable disables it"; packages that need lifecycle scripts (better-sqlite3) go into CLAUDE_PLUGIN_DATA "from a hook", which the setup mod does. So no setting moves the automatic install, and the cache keeps about 71 MB of dev packages while the root holds package.json and the lockfile.
2026-11-29: The shadowing defect found while checking this card, and its fix (d6a042c, 73716cc), moved to TRDD-OHT6VNEM.
2026-11-29: Box 1 was briefly narrowed to the shadowing fix, then restored the same day: the USER's words confirm that Claude Code installs the dependencies; they do not release the goal of keeping dev packages out of the cache.
2026-11-29: Open USER question (asked 2026-11-29, unanswered): move package.json and the lockfile out of the plugin root, so Claude Code skips its automatic install and only the setup mod installs better-sqlite3 into CLAUDE_PLUGIN_DATA? The docs say the install runs only when the root holds both files; the cost is moving the dev manifests (npm scripts, CI and publish.py follow).
2026-11-29: Moved to backburner, not blocked: trddgrep refuses blocked without a blocker card (3P-KAN-06), and the wait is on a USER decision; backburner keeps trddgrep next from pulling it before the USER answers. unblock-when was cleared, because it acts only on a blocked card.
