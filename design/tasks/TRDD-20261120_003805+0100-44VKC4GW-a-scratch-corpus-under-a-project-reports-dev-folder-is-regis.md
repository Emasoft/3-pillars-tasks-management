---
trdd-id: 44VKC4GW
title: a scratch corpus under a project reports_dev folder is registered as a host corpus
column: backburner
status: tasked
created: 2026-11-20T00:38:05+0100
updated: 2026-11-20T00:38:05+0100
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
approval-datetime: 2026-11-20T00:38:05+0100
---

# a scratch corpus under a project reports_dev folder is registered as a host corpus

## Issue
The host registry `~/.claude/3-pillars/corpora.json` lists a scratch corpus as a host corpus: `<project>/reports_dev/mods-expert-developer-agent/8jxc-probe/corpus/design`, a probe fixture a mods agent built on 2026-11-19 (read by the main session on 2026-11-20; 4 entries in all). `observeCorpus` in `src/lib/pillar/registry.ts` skips only corpora under the temp roots (`underTempRoot`: `os.tmpdir()` and `/tmp`). Agents put scratch corpora in gitignored `*_dev` folders by rule, so every verb run on such a fixture registers it, and the registry never drops an entry.
## Task
Decide which scratch locations besides the temp roots never enter the registry (for example a corpus whose path holds a folder named `*_dev` inside a git work tree), implement it in `observeCorpus` with a WHY comment, and test it. The existing 8jxc-probe entry stays until the USER says whether to remove it: the registry is in the USER home, outside any repository.
## Acceptance
- [ ] A verb run on a corpus under `<repo>/reports_dev/` (or the chosen rule) adds no registry entry, a real project corpus still does, and a test covers both.
- [ ] The USER has the question of the existing 8jxc-probe entry.

## Approval log

- 2026-11-20T00:38:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
