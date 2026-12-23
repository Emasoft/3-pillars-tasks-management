---
trdd-id: BPRFGVOV
title: publish.py writes release notes into reports so the pre-push gate scans them
column: complete
status: archived
created: 2026-11-29T00:38:27+0100
updated: 2026-11-29T08:44:24+0100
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
approval-datetime: 2026-11-29T00:38:27+0100
implementation-commits: [c704ef7]
---

# publish.py writes release notes into reports so the pre-push gate scans them

## Task

This repo's adapted publish.py writes the release notes to reports/publish/ (inside reports/, which this repo does not track) before its push. The pre-push hook then runs cpv-remote-validate plugin . --strict on the working tree, which scans that file; on 2026-11-29 a CPV INVISIBLE_TEXT false positive on it (CPV card TRDD-FMTALCP3) blocked the v0.2.1 push. The CPV 5.32.1 canon writes them to reports_dev/publish/ (gitignored), per the CPV session; not read here. Move this repo's release-notes path to reports_dev/publish/ and then drop the local workaround line /reports/publish/ from .git/info/exclude.

## Acceptance

- [x] publish.py writes release notes under reports_dev/publish/, with a WHY comment naming this card
- [x] the .git/info/exclude line for /reports/publish/ is removed and a publish run leaves git status clean

## Approval log

- 2026-11-29T00:38:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T08:44:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes checked on the 0.2.4 release.

## Notes

2026-11-29 main agent: both release-notes paths in scripts/publish.py (the renderer and stage_gh_release) now point at reports_dev/publish/, which .gitignore covers (*_dev/); the /reports/publish/ line and its comment are gone from .git/info/exclude, and the old notes moved to reports_dev/main-agent/publish/. Box 2 can only be checked on the next publish run, so the card waits in dev until then.
2026-11-29 main agent, correction for the archived (immutable) TRDD-GNP3YBVA, recorded here because archived cards accept no edit: its closing note credits M1 to CPV TRDD-AQMC71MF, which covers hooks/plugin-setup/logic.ts only. M1's two rows were analysed today. scripts/install-rules.mjs:47 (parseSemver, a9e83db) is linear by construction: every repetition needs a literal . separator outside the [0-9A-Za-z-] class; on adversarial inputs, 10^4, 10^5 and 10^6 characters took about 0.1, 0.3 and 2-4 ms. src/lib/pillar/kinds.ts:327 is a comment above the pattern TRDD-TSDMKH76 had already made linear. N1-N4 were never decided per line; they are only no longer emitted by CPV 5.32.1.
2026-11-29 main agent, refines the GNP3YBVA correction above: the M1 rows come from the CPV 5.23.2 run r-after-release (2026-11-20 02:54), which scanned 32bb763. There src/lib/pillar/kinds.ts:327 is PRRD_META_TAIL_RE with a leading [ \t]+, the real quadratic pattern later made linear by TRDD-TSDMKH76 (not a comment, as the note above says); scripts/install-rules.mjs:47 is the same parseSemver pattern that is still at HEAD (line 51), linear by construction.
2026-11-29 main agent: box 2 checked on the 0.2.4 release. Publish run 7 wrote reports_dev/publish/release-notes-0.2.4.md, .git/info/exclude has no /reports/publish/ line, and git status was clean right after the run (0 lines). The fix is c704ef7, shipped in 0.2.4.
