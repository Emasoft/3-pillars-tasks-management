---
trdd-id: 7UVVT1Q8
title: Contract and frontmatter-parse hardening after review
column: backburner
status: tasked
created: 2026-11-04T11:42:23+0100
updated: 2026-11-04T11:57:53+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T11:42:23+0100
parent-trdd: 53GAE0MO
---

# Contract and frontmatter-parse hardening after review

- [x] 1. Structural test: no file under src/ except src/lib/gray-matter-nocache.ts imports or requires the gray-matter package
- [x] 2. Pin gray-matter to exactly 4.0.3 in package.json and package-lock.json, npm ci still valid
- [x] 3. parseFrontmatter strips control characters from the language echoed in the refusal message
- [ ] 4. Tests: set and prrdgrep show refuse non-YAML frontmatter fences and run nothing
- [x] 5. show --json frontmatter carries every top-level value as written, never YAML-typed
- [x] 6. show --json npt and eht keep non-local refs as written, like blocked-by
- [x] 7. Help text states that --version must be the only argument

## Approval log

- 2026-11-04T11:42:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
