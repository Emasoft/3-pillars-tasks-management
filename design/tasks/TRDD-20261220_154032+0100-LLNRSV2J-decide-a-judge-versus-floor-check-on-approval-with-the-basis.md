---
trdd-id: LLNRSV2J
title: decide a judge-versus-floor check on approval, with the basis read from the code and the open limits
column: todo
status: tasked
created: 2026-12-20T15:40:32+0100
updated: 2026-12-20T17:17:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T15:40:32+0100
---

# decide a judge-versus-floor check on approval, with the basis read from the code and the open limits

Owns the judge-versus-floor question left by the archived FQ8T7LC4 and UQSL6F6W (both closed on boxes the main agent wrote at closing; this card holds the open part, so the decision is not final on those boxes alone). Facts, each read or probed 2026-12-20: (1) The rank ladder is AUTHORITY_RANK in trdd-vocabulary.ts 361 to 368: none 0, orchestrator 1, chief-of-staff 2, manager 3, user 4, maestro 4. (2) At card creation the author's rank comes from the --authority option (trdd-create.ts around 254 to 265), compared with the floor, so a mandate is valid only when authority >= floor; it is not derived from an identity. (3) The move verb's --approver flag takes only user, main-agent@project or agent-name#uuid: --approver orchestrator@z36 exit 2 on a floor-user card; an approver main-agent@z35 (not on the ladder) moved a floor-user card, exit 0, lint warned only APPROVAL-NO-TOKEN. (4) A stored approval-judge of orchestrator@z36 on a hand-written card was accepted by lint (one warning, no rank finding). (5) No file under src compares an approval-judge with the floor (searched for approval-judge, approvalJudge, AUTHORITY_RANK; the bodies of promoteTrdd, refuseTrdd, advanceColumn, archiveTrdd read whole; the seven gate helpers they call not opened). (6) No card of this corpus has a floor above none (regex over 724 files, line-start, quoted and indented spellings). INFERENCE, not read: that the missing rule is explained by identities carrying no title. Limits: one verb, one floor, one judge shape per probe; flow-style and broken-header spellings of the floor not covered; the mandated-by comparison in trdd-edit-guard.ts 328 to 333 was not reopened this round. Owed: read those gate helpers and the edit-guard mandate check, then decide between accept-as-design (record why) and a warning rule driven by the --authority source.

## Notes

- 2026-12-20 read of the mandate check in src/lib/trdd-edit-guard.ts, lines 315 to 340 whole: when mandate is true, mandated-by (lower-cased, 'self' read as none) and min-approval-requirement are looked up in AUTHORITY_RANK; an unknown value on either side is refused ('the ladder does not know'); mandated-by ranked below the floor is refused ('that is not an approval, it is a forged one'). So a stored field that names a TITLE IS ranked against the floor, on the edit path: it is mandated-by, not approval-judge. approval-judge holds an identity (user, main-agent@project, name#uuid), and by the reads and probes on this card nothing ranks it. Narrowed limit: this is the edit guard's write path for a mandate card; whether move or archive reach it was not traced. Owed on this card: the gate helpers' bodies, the doctor's MANDATE-FORGED rule in context, then the decision.
- 2026-12-20 doctor rule read in context (trdd-doctor.ts 1660 to 1700 whole): MANDATE-FORGED (error) and MANDATE-UNKNOWN-AUTHORITY (warn) rank mandated-by against the floor only when mandate is true; the same logic as the edit guard. Neither reads approval-judge. Wording, scoped to what was read and probed: the move flag refuses a title as approver; a stored approval-judge may hold a title (lint accepted orchestrator@z36 with only APPROVAL-NO-TOKEN); no rule or verb found so far ranks a stored approval-judge, by search over src and whole reads of the four store verbs, the edit-guard mandate check and this doctor rule; the seven gate helpers and the doctor lint block past 210-character cuts were not read to the end. Closure basis of FQ8T7LC4 and UQSL6F6W: boxes written by the main agent; no independent acceptance exists, and the question stays open here until the owed reads are done. Load reading at this note: 15:43  up 6 days,  6:11, 1 user, load averages: 31.42 31.27 28.15
- 2026-12-20 the gate helpers read, saved to a scratch file and read whole except where stated: completionGateRefusal, nptGateRefusal, derivedFlagGateRefusal and homePathGateRefusal in trdd-store.ts 1720 to 1860 whole; soleClaimArchiveRefusal 1866 to its kept-list loop (the last lines that build the message were past my read window, about 20 lines); refuseUnsafe and headerRefusal whole except the first six comment lines of refuseUnsafe. None of them reads approval-judge, an approver or AUTHORITY_RANK; they gate on npt/eht children, acceptance boxes, derived flags, home paths and header text, never on who approved. So the open facts are now: no file read ranks a stored approval-judge; the mandate check ranks mandated-by (a title) against the floor on the edit and doctor paths. Still unread: the end of soleClaimArchiveRefusal, the doctor lint block past its 210-character cuts, and every use site of trdd-vocabulary's authority list outside the files named. The decision (accept as design, or a warning rule driven by the --authority source) is NOT taken here: a ranking rule for a stored judge would need a title on the identity, which the grammar of --approver does not carry, and that choice touches how approval is meant to work, so I record the facts and leave the card open. Load at this note 17:13 was 92.39.

## Approval log

- 2026-12-20T15:40:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T15:40:45+0100 — column → todo by main-agent@3-pillars-tasks-management. owns the open judge-versus-floor question; reads and probes listed on the card.
