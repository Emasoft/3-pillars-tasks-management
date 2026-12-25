---
trdd-id: DZRRWNRH
title: Port the three 3-pillars rules and their references into rules/
column: complete
status: archived
created: 2026-11-04T12:15:07+0100
updated: 2026-12-25T19:11:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T12:15:07+0100
parent-trdd: 53GAE0MO
implementation-commits: [dd3d099, 028f1f8]
---

# Port the three 3-pillars rules and their references into rules/

## Approval log

- 2026-11-04T12:15:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T16:02:29+0100 — column → human_review. boxes met; committed in dd3d099 and 028f1f8
- 2026-12-25T19:11:15+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code.

## Acceptance

- [x] six files in rules/ and rules/references/ ported from the janitor (main + fix/prrd-bootstrap-init), governance-trdd-kanban.md and trdd-read-whole-card.md not ported (D7)
- [x] INERT callout, janitor marker and rule-stamp removed; FULL REFERENCE pointers are {{3P_DATA_DIR}}/rules-reference/<one of the three>; janitor implementation located as ai-maestro-janitor today (D2)
- [x] statements contradicted by this repo's code fixed, each with its code file:line (report)
- [x] tests/rules-text.test.mjs passes, each assertion seen failing once when neutered
- [x] committed (orchestrator)
- [x] F1 orphan notice under the H1 of the three rules, required by tests/rules-text.test.mjs
- [x] F2 rule 12 Approval log wording restored to before dd3d099; spike card minted, rule and code disagree on Approval log appends to archived cards
- [x] F3 USER root stated as what userDesignRoot resolves (trddgrep env prints no USER root), rung order of user-design-root.ts, ONE USER store claim dropped
- [x] F4 tests/prrdgrep-golden-guard.test.mjs proves the golden half against dist/prrdgrep.mjs, each assertion neutered once
- [x] F5 migration plan section 4 installer requirements (DATA dir references, substitution, byte comparison, orphan notice)
- [x] F6 backburner card minted for rewriting the py command surfaces in the references to prrdgrep and trddgrep verbs

## Work log

- 2026-11-04 P1b-1 (smart-worker): created rules/{prrd-design-rules,trdd-design-tasks,universal-kanban}.md and rules/references/{prrd-design-rules-full,trdd-design-tasks-full,universal-kanban-3p300-columns}.md. Edits: (a/e) header marker + INERT/CONDITIONAL callout removed from 5 files; (b) 3 pointers to {{3P_DATA_DIR}}/rules-reference/; (c) trdd-drift, trdd_common, the STATE hook and /janitor-global-disarm located in ai-maestro-janitor today (D2); (d) USER root ~/.claude/3-pillars/design (user-design-root.ts:22-33), rule 12 freeze list per DEFINITIVE_COLUMNS/isDefinitiveCard (trdd-vocabulary.ts:126-171, trdd-store.ts:1729-1733) - rule-text change to confirm, refused proposals re-proposable (trdd-store.ts:1190-1234), archived row complete vs completed (expectedZone), lifecycle heading, LOCAL root in-tree (kinds.ts:365,386), PRRD enforcement via prrdgrep (edit-guard.ts:216-225). Left: prrd-edit.py/get-prrd.py/findprrd.py/findtrdd surfaces in the -full refs, spec-version citations. Test tests/rules-text.test.mjs: 4 pass, 0 fail; each assertion neutered once and seen failing. Report: reports_dev/smart-worker/20261104_122418+0100-p1b1-rules-port.md. Not committed.

## Evidence

- 2026-12-25: the three rules and their references are in rules/ and rules/references/, and tests/rules-text.test.mjs passes.
