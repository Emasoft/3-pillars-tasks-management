---
trdd-id: XMM8V3DZ
title: two development packages have known vulnerabilities
column: complete
status: archived
created: 2026-12-23T01:27:36+0100
updated: 2026-12-24T21:48:49+0100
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
approval-datetime: 2026-12-23T01:27:36+0100
---

# two development packages have known vulnerabilities

npm audit on 2026-12-23, after npm ci in a fresh clone of the 0.3.0 release branch: cross-spawn critical, minimatch low. Both are pulled in by development tools; package.json has no runtime dependency, so the plugin that users install holds neither. The trivy check of the CI preflight passed on the same tree.

## Acceptance

- [x] npm audit reports nothing for cross-spawn and minimatch, and the full suite passes with the new versions

## Evidence

- 2026-12-24: cross-spawn 7.0.6 to 7.1.2 and minimatch 11.0.9 to 11.0.22, with the two packages that minimatch brings, in package-lock.json alone. npm audit finds 0 vulnerabilities. eslint, the only tool that uses them, runs clean over src and tests, and the bundles build to the same bytes. The full suite with them is still owed.
- 2026-12-24, release 0.3.0: npm audit finds 0 vulnerabilities in the released tree, also in scripts/build-deps. The full suite passed twice in the publish run with these versions (99 of 99 each), and the push, whose gate runs it twice more, went through. GitHub's own red tests on this commit have other causes (TRDD-HNBZOTR4).

## Approval log

- 2026-12-23T01:27:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T21:48:38+0100 — column → ai_review. Evidence read again by the main agent.
- 2026-12-24T21:48:49+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Released in 0.3.0.
