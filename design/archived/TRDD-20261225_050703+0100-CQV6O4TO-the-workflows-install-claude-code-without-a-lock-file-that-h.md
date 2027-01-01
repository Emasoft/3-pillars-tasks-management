---
trdd-id: CQV6O4TO
title: the workflows install Claude Code without a lock file that holds its checksum
column: complete
status: archived
created: 2026-12-25T05:07:03+0100
updated: 2026-12-26T19:47:11+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-25T05:07:03+0100
---

# the workflows install Claude Code without a lock file that holds its checksum

Found on 2026-12-25 by zizmor (rule `adhoc-packages`, level note) on pull request 72 and, before it, on `main` (code scanning alerts 1 and 4).

`.github/workflows/ci.yml` and `.github/workflows/release.yml` install Claude Code with `npm install -g @anthropic-ai/claude-code@<exact version>`. The version is exact, but no lock file holds the checksum of the package or of the packages it brings. npm compares a download with the checksum the registry gives at that moment, not with one recorded here. `scripts/pinned-claude.mjs` fetches the same version on a development machine in the same way.

## Design

Put a small folder with its own `package.json` and `package-lock.json` in the repository, holding only Claude Code, and let both workflows and `scripts/pinned-claude.mjs` install from it with `npm ci`. The version is then written in one place. Not decided: where the folder goes, so that Claude Code does not install these packages for users of the plugin (see TRDD-TC6JUP7D).

## Done when

- [x] Both workflows and `scripts/pinned-claude.mjs` install Claude Code from a lock file with checksums.
- [x] A changed checksum in the lock file makes the install fail (tried once).
- [x] The two code scanning alerts are closed by GitHub after the change is on `main`.
- [x] A user who installs the plugin does not get this folder's packages (tried with a real install).

## Notes

2026-12-26: GitHub closed the two alerts, 5 and 6, at 16:24:53Z, right after pull request 73 was merged.
2026-12-26, the checksum trial: in a copy with one character changed in every checksum of the lock file, scripts/pinned-claude.mjs ended with an error of npm, EINTEGRITY, and installed nothing. Both workflows call that script.
2026-12-26: the installed 0.5.0 holds the two small files of .github/claude-code and no package of them: its node_modules has only what the root of the plugin names.

## Approval log

- 2026-12-25T05:07:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T19:47:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. all four boxes tried, the last with the installed release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
