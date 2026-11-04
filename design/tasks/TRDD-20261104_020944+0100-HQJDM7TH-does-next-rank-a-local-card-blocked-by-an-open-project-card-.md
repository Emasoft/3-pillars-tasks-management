---
trdd-id: HQJDM7TH
title: does next rank a LOCAL card blocked by an open PROJECT card as ready
column: todo
status: tasked
created: 2026-11-04T02:09:44+0100
updated: 2026-11-04T02:16:21+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-04T02:09:44+0100
---

# does next rank a LOCAL card blocked by an open PROJECT card as ready

## Finding

The 2fa06a4 worker (TRDD-SEDTR2J8, reports_dev/smart-worker/20261104_020741+0100-sedtr2j8-fix.md) read readyQueueFrom in src/lib/trdd-doctor.ts (~1797, the next verb) and findOrderCycles in src/lib/trdd-graph.ts:641 (byId.has): both resolve refs in one root, and readyQueueFrom counts an unresolved ref as done. ? INFERRED, not measured: a LOCAL card whose blocked-by or npt names an OPEN PROJECT card may rank as ready in next, and a wait-for ring crossing roots is not detected.

## Done when

- [ ] measured on a scratch LOCAL corpus with a PROJECT sibling, with same-root controls: next with a LOCAL card blocked by an open PROJECT card, a todo LOCAL card whose npt names an open PROJECT card (the sharper case: it is not in the blocked column), and a cross-root wait-for ring
Also check (review of 2fa06a4, ? INFERRED gap): whether unblock-when trdd: predicates (trdd-doctor.ts ~1876-1894) resolve across roots. Optional guard test (review of e5724bd): findTrddInSibling on a PROJECT dir returns null for an id in that root, and from the LOCAL dir returns the PROJECT card.
- [ ] each confirmed case resolves through findTrddAcrossRoots (src/lib/trdd-store.ts), or the reason it stays single-root is recorded
- [ ] tests with mutations for each confirmed case

## Approval log

- 2026-11-04T02:09:44+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T02:09:47+0100 — column → todo. USER directive 2026-11-03: fix all the tools issues. (TRDD-SEDTR2J8 known limit)
