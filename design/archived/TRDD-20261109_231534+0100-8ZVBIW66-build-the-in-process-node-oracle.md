---
trdd-id: 8ZVBIW66
title: Build the in-process Node oracle
column: complete
status: archived
created: 2026-11-09T23:15:34+0100
updated: 2026-11-18T19:06:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:34+0100
labels: [kanbangrep, kgrep-e11]
npt: [N5LFRS19]
---

# Build the in-process Node oracle

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K94.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [x] reads cards through the dist modules and writes nothing; the registry and design-dir mtimes are compared before and after

## Approval log

- 2026-11-09T23:15:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T18:54:20+0100 — column → dev by main-agent@3-pillars-tasks-management. its npt TRDD-N5LFRS19 is complete and a sonnet-worker builds the oracle from the brief docs_dev/briefs/8ZVBIW66-K94-oracle-brief.md
- 2026-11-18T19:06:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. its box is met by commit a7c5ef9, read by the main session.

## Step 1 result (2026-11-18)

A sonnet worker stopped after step 1, as its brief required (report `reports_dev/kanbangrep/20261118_170410+0100-K94-oracle.md`, private, read whole by the main session): `dist/trddgrep.mjs` exports nothing and importing it runs the CLI; the pieces the oracle needs are script-local in `src/scripts/trddgrep.mjs`. Of its three options the main session chose B, after the advisor: move them into `src/lib/pillar/` with a library bundle, so the oracle reads the code trddgrep runs and not a copy of it. That work is TRDD-N5LFRS19, now this card's npt. Constraints for this card from plan section 5 and E1, read whole: X2 compares the mtimes AND the inodes of every corpus dir before and after; K01 step 1 needs a second mode that prints `{data, error}` per frontmatter through gray-matter and js-yaml from `node_modules`. Nothing was written by the worker but scratch under `reports_dev/kanbangrep/K94/`.

## Result (2026-11-18)

Commit a7c5ef9 (two sonnet-workers; reports `reports_dev/sonnet-worker/20261118_184849+0100-8ZVBIW66-K94-oracle.md` and `reports_dev/sonnet-worker/20261118_190003+0100-8ZVBIW66-K94-step2.md`, both read whole by the main session, with the final `scripts/kanbangrep-oracle.mjs` and the `card-graph.ts` diff). `scripts/kanbangrep-oracle.mjs` imports only `dist/card-graph.mjs`: modes `cards`, `next`, `blocked` (K96-K98 form) and `frontmatter` (K01 step 1), one JSON object per line with sorted keys; before and after its work it snapshots kind, dev, inode, size and mtime in ns of the design dir, of the PROJECT sibling a LOCAL corpus reads, and of the registry file (`registryPath()`, `$HOME/.claude/3-pillars/corpora.json`), and exits 3 with no stdout when they differ (X2). The library bundle re-exports `readyQueueFrom`, `parseFrontmatter`, `registryPath`, `projectDesignDirForLocal`, so nothing is copied. DEPARTURE FROM THE PLAN, decided by the main session: mode 4 gives trddgrep's `parseFrontmatter` (gray-matter and js-yaml plus the language-fence refusal, the engine overrides and the mapping check), not bare gray-matter, because the Rust tool must accept and refuse what trddgrep does. Reported by the workers, not rerun by the main session: parity 23 of 23 the same after each rebuild of `dist/trddgrep.mjs` (now sha256 f5aa25b0…6d73); on a copy of `design/` `next` equals `trddgrep next --limit 0` in all 326 rows, `blocked` equals `why`/`show` on three blocked cards, mode 4 equals `trddgrep show` on 11 edge fences including message text; 8 oracle tests pass and five mutations each fail one; guard tests pass; typecheck 27. Not run: the oracle on the real corpora (K95-K98 do that), write paths of trddgrep after the bundle reorder. Process note: the first draft was not committed before the second worker rewrote it.
