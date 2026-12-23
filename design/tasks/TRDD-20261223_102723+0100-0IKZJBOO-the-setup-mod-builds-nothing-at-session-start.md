---
trdd-id: 0IKZJBOO
title: the setup mod builds nothing at session start
column: backburner
status: tasked
created: 2026-12-23T10:27:23+0100
updated: 2026-12-23T10:27:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [plugin-setup-mod, precompiled-binaries]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:27:23+0100
supersedes: [OIWGS6AX]
---

# the setup mod builds nothing at session start

Issue 69, from the project of the plugin validator, 2026-12-23. The USER ruled on 2026-12-03 that users never compile. hooks/plugin-setup runs scripts/build_tools.py when a file declared under bundles in setup.config.json is missing (runBuild in register.ts, buildDecision in logic.ts), and that script can download a build library. The built files ship with the plugin, so it happens only on a damaged install.

A missing or changed file is to be named, with the way to get it back (update or reinstall the plugin; the skill rebuild-binaries for a developer). Decide whether a tracked list of checksums finds a changed file, as the template of the validator does, and what then stays of the build key of setup.config.json, whose schema other plugins may copy.

## Acceptance

- [ ] no session start runs a build or downloads a build library; a missing declared file is named with the way to get it back, held by a test
- [ ] a declared file that differs from what was shipped is named too, or the card says why it is not looked for
- [ ] issue 69 has the answer, and the config schema that comes out of this is stated there

## Approval log

- 2026-12-23T10:27:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
