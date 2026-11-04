---
trdd-id: 7UVVT1Q8
title: Contract and frontmatter-parse hardening after review
column: dev
status: tasked
created: 2026-11-04T11:42:23+0100
updated: 2026-11-04T12:26:54+0100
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
implementation-commits: [cec3340]
---

# Contract and frontmatter-parse hardening after review

- [x] 1. Structural test: no file under src/ except src/lib/gray-matter-nocache.ts imports or requires the gray-matter package
- [x] 2. Pin gray-matter to exactly 4.0.3 in package.json and package-lock.json, npm ci still valid
- [x] 3. parseFrontmatter strips control characters from the language echoed in the refusal message
- [x] 4. Tests: set and prrdgrep show refuse non-YAML frontmatter fences and run nothing
- [x] 5. show --json frontmatter carries every top-level value as written, never YAML-typed
- [x] 6. show --json npt and eht keep non-local refs as written, like blocked-by
- [x] 7. Help text states that --version must be the only argument

## Approval log

- 2026-11-04T11:42:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T12:23:37+0100 — column → dev. revision round R1-R6 in progress

## Revision round

- [x] R1. frontmatterAsWritten replaced by a js-yaml safeLoad FAILSAFE_SCHEMA parse in src/lib/gray-matter-nocache.ts, js-yaml pinned 3.15.2 devDependency, raw block refused on a language fence, null forms pinned
- [x] R2. janitor-contracts tests restore ticket-evidence deepEqual and cover block scalar, nested map, trailing comment, quoted key, indented comment, CRLF, three null forms, malformed local npt/eht ref
- [x] R3. single-import test widened to js-yaml, any quoted literal outside gray-matter-nocache.ts fails, comment calls it a tripwire
- [x] R4. refusal strips Cc and Cf characters from the echoed fence language and file path, U+202E tested
- [x] R5. prrdgrep show and specgrep show refuse a language-fenced file with non-zero exit, stderr naming the file, empty stdout, tested
- [x] R6. frozen-contract wording updated to the R1 shape in the show --json comment, trddgrep help, and TRDD-E5TV4T47
