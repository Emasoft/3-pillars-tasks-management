---
trdd-id: VPCC0KTG
title: better-sqlite3 install downloads an unverified prebuilt binary
column: cancelled
status: archived
created: 2026-11-05T03:36:16+0100
updated: 2026-12-26T03:20:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T03:36:16+0100
---

# better-sqlite3 install downloads an unverified prebuilt binary

Item 10 (staging list v4, 2026-11-04, security). ensure-deps.sh runs `npm run install` in node_modules/better-sqlite3, whose script is `prebuild-install || node-gyp rebuild --release` (seen in the binding log). This runs at the first session and again whenever the Node ABI or the package files change (the up_to_date check; orch-read). That the lockfile integrity hashes do not cover the downloaded binary is INFERRED. Proposed: record how the binary is verified, or build from source.

## Approval log

- 2026-11-05T03:36:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T03:20:32+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the download is gone.

## Done when

- [ ] dev-time npm ci hardening of the checkout (.npmrc safety keys such as ignore-scripts), split from the refused proposal V77D8U7G on 2026-11-05: the refusal covers only the runtime install into $CLAUDE_PLUGIN_DATA.

## Notes

- 2026-12-26: better-sqlite3 is gone, so nothing downloads a binary at run time. The development install is npm ci with a lock file that holds a checksum for each package.
