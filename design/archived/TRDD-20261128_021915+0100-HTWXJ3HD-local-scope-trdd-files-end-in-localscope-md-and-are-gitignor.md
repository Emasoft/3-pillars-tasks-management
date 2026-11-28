---
trdd-id: HTWXJ3HD
title: LOCAL scope TRDD files end in _localscope.md and are gitignored by design rule
column: complete
status: archived
created: 2026-11-28T02:19:15+0100
updated: 2026-11-28T03:40:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-28T02:19:15+0100
implementation-commits: [3d6a504, c1e913c, 2a3f2d6, 40193ce]
---

# LOCAL scope TRDD files end in _localscope.md and are gitignored by design rule

USER, 2026-11-28 (verbatim): "by default TRDDs are project scoped and git tracked (along with the whole design folder content). But for the tasks regarding the editing local files, the TRDD can be locally scoped and untracked. Since it can be hard to keep track of which is which, locally scoped TRDD .md files should have the base name ending in _localscope. so it would be easy to automatically add a rule to the gitignore that will ignore all files in design/ ending with _localscope.md . can you do it?" Follow-up, USER, 2026-11-28 (verbatim): "ok, you can keep the path. but the TRDD .md files that are local scoped must still end with _localsvope.md. if any of the two conditions are met (in the path or with the suffix) the TRDD is to be treated as local scope." (main agent reads _localsvope as a typo of _localscope, the spelling of the first message.) Rule: a TRDD is LOCAL when it lies in a LOCAL root or its file name ends in _localscope.md; every LOCAL card name ends in _localscope.md; any *_localscope.md under design/ is gitignored automatically (tools ensure design/.gitignore holds the line, verified with git check-ignore before the write). Plan: per-card classifier in kinds.ts; filename readers accept the suffix; new writes it; lint and fix (missing suffix, scope contradiction, project card citing a suffixed card); migration rename of the existing LOCAL cards; rules, reference, README, help, cspell word; tests per item. Outside this repo: tell the ai-maestro-janitor session (its rule copy and detectors).

## Approval log

- 2026-11-28T02:19:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28 — implemented in 3d6a504 (suffix ⇒ LOCAL, new --local, ignore line), c1e913c (move of ignored cards), 2a3f2d6 (per-card lint: LOCAL-SUFFIX-MISSING, LOCAL-CARD-TRACKED, PROJECT-CITES-LOCAL), 40193ce (rules, reference, README); the one LOCAL card JI54NCEE renamed by fix; follow-up TRDD-GT8N5C6I; the janitor session told. Spelling _localscope pending the USER's confirmation (asked 2026-11-28). Closed by main-agent@3-pillars-tasks-management.
- 2026-11-28T03:40:20+0100 — column → dev by main-agent@3-pillars-tasks-management. implemented in 3d6a504, c1e913c, 2a3f2d6, 40193ce.
- 2026-11-28T03:40:20+0100 — COMPLETE by main-agent@3-pillars-tasks-management. acceptance boxes ticked; checks: scope-classifier, prrd-init, local-card-move, cross-scope-refs, rules-text, installer 26/26, uninstall-rules 16/16.

## Plan (2026-11-28, main agent)

- LOCAL when in a LOCAL root or the name ends in _localscope.md; the classifier checks the suffix first (kinds.ts scopeOfDesignDir); slug readers strip the suffix (splitTrddFilename, trdd-store renamedTrddPath, trdd-graph citedStemCard).
- `new` takes scope from the corpus it writes into; into a LOCAL corpus it writes the suffix; `new --local` mints a suffixed LOCAL card (no project-id) into a project design/.
- The ignore line `**/design/**/*_localscope.md` goes to the git-root .gitignore through the prrd-init writer (append, git check-ignore, restore and refuse on failure); `prrdgrep init` adds it too.
- Next increments: (2) move/archive use a plain rename for an ignored card (git mv at trdd-store.ts 724 and 873 is unconditional); (3) per-card scope in lint (today a --local card fails SCOPE-CONTRADICTS-PATH; the KNOWN GAP test pins it), LOCAL-SUFFIX-MISSING with a fix rename, scope-field contradiction, tracked _localscope file, project card citing a suffixed card; (4) rename the 1 existing LOCAL card in .claude/local/design; (5) rules, reference, README, help, cspell word; (6) tell the janitor session the commits.
- Spelling: _localscope (the USER first message); the second message _localsvope read as a typo, confirmation asked 2026-11-28.

## Acceptance

- [x] A card whose file name ends in _localscope.md is LOCAL scope, and a card in a LOCAL root is LOCAL (3d6a504; scope-classifier tests).
- [x] trddgrep new writes the suffix for a LOCAL card, new --local mints one into a project design/, and the **/design/**/*_localscope.md line is added to the git-root .gitignore (3d6a504; prrd-init tests; the README example run in a scratch repo exits 0 and git ignores the card).
- [x] move, archive and lint handle LOCAL cards (c1e913c, 2a3f2d6; local-card-move, cross-scope-refs tests; this repo lints with no finding from the four scope rules).
- [x] The rules, their reference and the README state the rule (40193ce; rules-text test), and the one existing LOCAL card JI54NCEE carries the suffix.
