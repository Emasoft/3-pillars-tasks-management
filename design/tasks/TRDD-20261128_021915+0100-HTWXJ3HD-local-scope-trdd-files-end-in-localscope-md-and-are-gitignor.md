---
trdd-id: HTWXJ3HD
title: LOCAL scope TRDD files end in _localscope.md and are gitignored by design rule
column: backburner
status: tasked
created: 2026-11-28T02:19:15+0100
updated: 2026-11-28T02:19:15+0100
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
---

# LOCAL scope TRDD files end in _localscope.md and are gitignored by design rule

USER, 2026-11-28 (verbatim): "by default TRDDs are project scoped and git tracked (along with the whole design folder content). But for the tasks regarding the editing local files, the TRDD can be locally scoped and untracked. Since it can be hard to keep track of which is which, locally scoped TRDD .md files should have the base name ending in _localscope. so it would be easy to automatically add a rule to the gitignore that will ignore all files in design/ ending with _localscope.md . can you do it?" Follow-up, USER, 2026-11-28 (verbatim): "ok, you can keep the path. but the TRDD .md files that are local scoped must still end with _localsvope.md. if any of the two conditions are met (in the path or with the suffix) the TRDD is to be treated as local scope." (main agent reads _localsvope as a typo of _localscope, the spelling of the first message.) Rule: a TRDD is LOCAL when it lies in a LOCAL root or its file name ends in _localscope.md; every LOCAL card name ends in _localscope.md; any *_localscope.md under design/ is gitignored automatically (tools ensure design/.gitignore holds the line, verified with git check-ignore before the write). Plan: per-card classifier in kinds.ts; filename readers accept the suffix; new writes it; lint and fix (missing suffix, scope contradiction, project card citing a suffixed card); migration rename of the existing LOCAL cards; rules, reference, README, help, cspell word; tests per item. Outside this repo: tell the ai-maestro-janitor session (its rule copy and detectors).

## Approval log

- 2026-11-28T02:19:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
