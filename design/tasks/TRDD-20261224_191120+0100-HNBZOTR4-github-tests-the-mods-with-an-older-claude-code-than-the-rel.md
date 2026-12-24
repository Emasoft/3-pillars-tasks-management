---
trdd-id: HNBZOTR4
title: GitHub tests the mods with an older Claude Code than the release gate, and the release of 0.3.0 is red there
column: design_ai_review
status: tasked
created: 2026-12-24T19:11:20+0100
updated: 2026-12-24T19:16:10+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [github-ci, release]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-24T19:11:20+0100
---

# GitHub tests the mods with an older Claude Code than the release gate, and the release of 0.3.0 is red there

Found on 2026-12-24, right after 0.3.0 was released. The Release workflow failed: 3 of 676 mod tests, all in hooks/tests/kanban-live.test.ts, expect the time limit that the mod gives to a request and get undefined. .github/workflows/ci.yml and release.yml install Claude Code 2.1.332; the gates on this Mac ran 2.1.354. The same files, run here with both: 2.1.332 fails the same 3 tests with timeoutMs undefined, 2.1.354 passes all 17. So the tests need a kit that hands the time limit on, and nothing compared the two versions before the push. The published plugin itself is not affected: the mod also ends a request by a timer of its own.

## Acceptance

- [ ] ci.yml and release.yml install a version with which the whole mod suite passes, shown by a run of that version
- [ ] a test fails before a push when the version in the two files is not the one the mods were checked with
- [ ] CI and Release are green on GitHub for the next released commit

## Approval log

- 2026-12-24T19:11:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T19:14:14+0100 — column → design. Taken up: GitHub is red for 0.3.0, the cause is proven.
- 2026-12-24T19:16:10+0100 — column → design_ai_review. Design: the version of the declarations, which the mod type check already compares with the installed Claude Code, becomes the version that both workflows install.
