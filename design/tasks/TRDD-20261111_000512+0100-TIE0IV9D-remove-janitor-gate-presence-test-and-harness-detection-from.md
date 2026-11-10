---
trdd-id: TIE0IV9D
title: remove janitor gate, presence test and harness detection from install-rules.mjs
column: todo
status: tasked
created: 2026-11-11T00:05:12+0100
updated: 2026-11-11T00:32:23+0100
current-owner: user
created-by: user
task-type: refactor
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-11T00:05:12+0100
parent-trdd: QOTJU5XU
---

# remove janitor gate, presence test and harness detection from install-rules.mjs

## Approval log

- 2026-11-11T00:05:12+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-11T00:08:23+0100 — column → todo. child of QOTJU5XU; the mechanical janitor-coupling removal independent of the tier decision

## Done when

- [ ] scripts/install-rules.mjs: remove janitorGate, presenceGate, isHarnessSession, harnessSkip, harnessLocked, readInstalledPlugins (if only used by gates), JANITOR_STAMP_RE, JANITOR_MARKER, JANITOR_SAFE, CONTESTED, NEVER, and the notice files for gate/presence/harness/stray
- [ ] the install path installs rules, references and shims unconditionally — no gate, no presence check, no harness skip
- [ ] the KNOWN janitor body retake logic (loadKnownBodies and its call site) is removed — the plugin no longer recognizes janitor rule bodies
- [ ] isStrayCacheCopy removed if it only served the presence gate
- [ ] all tests pass, typecheck clean
- [ ] parseSemver, cmpSemver, namedDataDirs: remove if only used by the gate/presence machinery (check callers first)
- [ ] BLOCKER: migrate the 17 USER-scope cards from ~/.claude/plugins/data/ai-maestro-janitor-ai-maestro-plugins/design/ to ~/.claude/3-pillars/design/ BEFORE committing the rung (b) removal — see ## Migration

## Migration

17 USER-scope items exist at ~/.claude/plugins/data/ai-maestro-janitor-ai-maestro-plugins/design/: 6 tasks, 4 archived, 7 specs. Removing rung (b) hides them from the tools. They must be MIGRATED to ~/.claude/3-pillars/design/ (preserving tasks/, archived/ and specs/ structure) before, or in the same change as, the rung (b) removal. An index rebuild (trddgrep index-verify --repair) follows the move.
