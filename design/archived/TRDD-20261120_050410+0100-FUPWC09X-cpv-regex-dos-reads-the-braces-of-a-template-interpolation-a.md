---
trdd-id: FUPWC09X
title: CPV REGEX_DOS reads the braces of a template interpolation as a quantifier
column: complete
status: archived
created: 2026-11-20T05:04:10+0100
updated: 2026-12-25T19:29:02+0100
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
approval-datetime: 2026-11-20T05:04:10+0100
---

# CPV REGEX_DOS reads the braces of a template interpolation as a quantifier

## Issue

CPV 5.23.2 reports REGEX_DOS (medium, counted as MINOR, which fails every run) on two `new RegExp(` lines built from template literals: scripts/install-rules.mjs:47 (parseSemver) and src/lib/pillar/kinds.ts:327 (PRRD_META_TAIL_RE). The provably-linear check `_new_regexp_is_provably_linear` (_skillaudit_typescript_context.py:1660, called at :1805) returns False for both, because `_regex_has_catastrophic_shape` reads the braces of the `${id}` and `${PRRD_META_ENTRY}` interpolations as a quantifier: `(?:\\.${id})*` is flagged while `(?:\\.abc)*` is not (reports_dev/fast-worker/gnp3-c/20261120_044906+0100-report-v3.md). parseSemver measured linear on four adversarial shapes up to 100,000 characters. kinds.ts:327 is still flagged after the fix of TRDD-TSDMKH76 (checked 2026-11-20 with CPV scan_content on a scratch copy). This is a fifth false positive beside the four of TRDD-IYUI457P.

## Task

With the USER's word, include it in the CPV issues filed for TRDD-IYUI457P; then re-run CPV --strict on this plugin. Do not rewrite either pattern only to satisfy the heuristic.

## Acceptance

- [x] The USER has said whether it is filed and fixed with the four of TRDD-IYUI457P.
- [x] A CPV release no longer reports REGEX_DOS on scripts/install-rules.mjs:47 and src/lib/pillar/kinds.ts:327.

## Approval log

- 2026-11-20T05:04:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T05:04:18+0100 — column → approval by main-agent@3-pillars-tasks-management. waits on the USER's answer on the CPV issues, with TRDD-IYUI457P.
- 2026-12-25T19:29:02+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the finding is gone. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

2026-11-28 main agent: the CPV session confirmed the REGEX_DOS lines are a CPV false positive. In 5.30.0 they fire only in the four bin/lib bundles (card-graph.mjs:137, prrdgrep.mjs:217, specgrep.mjs:217, trddgrep.mjs:259), not in src: the template-literal resolver follows only const NAME = '...', and the esbuild bundle declares var PRRD_META_KEY and assigns it inside its init function, so the interpolation stays opaque. CPV fixes the resolver in 5.31.0 or 5.31.1; the pattern stays unchanged. The USER said on 2026-11-28 "decide yourself on the remaining issues, just base your decisions on verified facts", which answers box 1.

## Evidence

- 2026-12-25: the strict validator (CPV 5.32.1) reported 0 critical, 0 major, 0 minor and 0 nit on the tree of release 0.4.0, so REGEX_DOS no longer fires in the bundles.
