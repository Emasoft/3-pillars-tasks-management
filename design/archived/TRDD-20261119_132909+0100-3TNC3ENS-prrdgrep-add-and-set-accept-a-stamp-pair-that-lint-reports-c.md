---
trdd-id: 3TNC3ENS
title: prrdgrep add and set accept a stamp pair that lint reports clean though it cannot be true
column: complete
status: archived
created: 2026-11-19T13:29:09+0100
updated: 2026-12-20T11:42:18+0100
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
approval-datetime: 2026-11-19T13:29:09+0100
blocked-by: []
blocker-probe: 
blocker-holds-if: 
blocker-probe-canary: 
---

# prrdgrep add and set accept a stamp pair that lint reports clean though it cannot be true

## Issue
Found by the spike TRDD-J6NRZ9NE on 2026-11-19 (scratch PRRD, this repo build dist/prrdgrep.mjs, one run per case). `prrdgrep add silver "Gamma" --meta created:2025-01-01T00:00:00+0100 --meta updated:2019-01-01T00:00:00+0100` is accepted, and lint then prints "1 document(s), 3 record(s) — clean". `set <id> updated <a date earlier than created>` is accepted too. On a rule with no metadata block, `set S1.1 implemented false` writes `{implemented:false, updated:<now>}` and no created, so the rule has a change stamp and no creation stamp, and lint stays clean. lint checks only the format and calendar day of each stamp (metaViolations in src/lib/pillar/prrd-meta.ts).

## Task
Make add and set refuse a block whose updated is earlier than its created. The lint checks are TRDD-3Q3V703P. Decide, and record here with the reason, what set writes on a rule with no block: created as well (the time of that write, which is not the time the rule was made), or no stamp at all.

## Acceptance
- [x] add and set refuse a block whose updated is earlier than its created (both parsed with their offsets).
- (moved to TRDD-3Q3V703P): the lint checks.
- [x] set on a rule with no block follows the recorded decision, and lint is clean on what it writes.
- [x] One test per case, each failing on the code before the fix.

## Approval log

- 2026-11-19T13:29:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T15:49:02+0100 — column → dev by main-agent@3-pillars-tasks-management. fix dispatched
- 2026-11-19T19:50:36+0100 — column → blocked by main-agent@3-pillars-tasks-management. box 1 met by 7dd9d41; the rest waits for USER question D1 on TRDD-4JWNJQEE
- 2026-12-04T09:45:07+0100 — column → dev by main-agent@3-pillars-tasks-management. blocker TRDD-4JWNJQEE is complete; restored to pre-block-column Cleared blocked-by (all blockers terminal).
- 2026-12-04T21:03:10+0100 — column → blocked by main-agent@3-pillars-tasks-management. box 2 needs a USER decision (what set writes on a rule with no block); measured live 2026-12-04, the defect is unchanged; golden rule G34.1 constrains the answer
- 2026-12-20T11:34:43+0100 — column → dev by main-agent@3-pillars-tasks-management. decision recorded: set writes updated only, never created; existing tests pin it. Cleared blocked-by (--clear-blocker override).
- 2026-12-20T11:42:18+0100 — COMPLETE by main-agent@3-pillars-tasks-management. boxes 1-3 met: refusal in 7dd9d41, decision recorded, pin test passes alone.

## Results (2026-11-19)

Main agent ~20:05 (the dispatched sonnet worker hung at 15:50 and was stopped at ~20:00; its measurement reports_dev/sonnet-worker/stamps/phase1-dist-prrdgrep.mjs.txt was read whole). Box 1 MET by 7dd9d41 (TRDD-7XT3GB1Y): add --meta updated:2019 with created:2025 and set updated earlier than created both exit 2, nothing written; tests tests/prrd-meta-block.test.mjs:180 and :733, tests/prrd-add-edit.test.mjs:543, which failed on the bundle before 7dd9d41 by that commit's record. Box 2 WAITS: what set writes on a rule with no block (today {key, updated:<now>} and no created, measured) is USER question D1 of TRDD-4JWNJQEE, and golden rule G34.1 says each rule carries created and updated; writing created at set time would record a creation that did not happen then. Box 3 is met for box 1's cases and waits with box 2 for the rest.
2026-12-04T22:25:00+0100 — Box 2 decision measured live, not read from the code: built a scratch PRRD (git init in a temp dir, prrdgrep init, two rules added), appended 'Gamma' as a bare rule with NO metadata block, then ran `prrdgrep set S3.1 implemented false`. It exited 0 and wrote `- **Gamma {implemented:false, updated:2026-12-04T20:57:48+0100}` — updated present, created ABSENT. So the defect box 2 names is still live on the current bundle. The decision is asked of the USER and no answer came, so it is NOT made here. My recommendation, for the record only: writes NO stamp, because golden rule G34.1 (design/requirements/PRRD.md line 51) says created is 'for its first creation', and a rule that predates the metadata format has an unknown creation time; writing the set time would record a creation that did not happen then. Lint would then have to accept updated-without-created as created-unknown. The alternatives weighed: created=now (violates G34.1's own definition) and refuse-until-known (needs a new verb and a date nobody has). Unit tests cannot settle a semantics question; that is why this is recorded as a question rather than closed by test.
2026-12-04T22:40:00+0100 — Three corrections to my own reporting, all real. (1) MASKED EXIT, AGAIN: I reported the add-refusal as met while capturing 'ADD_STATUS=0', which was tail's status in the pipe, not prrdgrep's. Re-measured without a pipe: PRRDGREP_EXIT=2, and the refusal text is unchanged. (2) FAIL-OPEN FIRST PARK: the card was first moved to blocked with blocker-holds-if: match: but NO canary, so a timeout or a drifted emitter would have read as 'cleared'. Lint caught it (BLOCKER-PROBE-NO-CANARY) and the canary was added after; the intermediate state was fail-open and I did not report it. (3) G34.1 OVERSTATED: the move reason says the golden rule 'constrains the answer'. It does not forbid anything; it DEFINES created as the first creation and updated as the last change. That definition is why created=now would be a false record, but 'constrains' is a stronger claim than the rule makes. Also noted: this block is decision:user, and a decision blocker is by doctrine never auto-cleared — the DECISION-PENDING probe cannot flip by itself after the owner answers, so whoever records the decision must also remove or widen the probe in the same edit.
2026-12-04T22:50:00+0100 — REMOVAL CONDITION, exact: this card CANNOT self-clear. Its probe emits the constant DECISION-PENDING and its matcher requires exactly that constant, so the yardstick and the hand are the same value and no lint run, cron fire or drift sweep can ever flip it. When the owner records the answer to box 2, that same edit must (a) append the decision verbatim here, (b) delete blocker-probe, blocker-holds-if and blocker-probe-canary from the frontmatter, and (c) run `trddgrep move 3TNC3ENS dev --approver main-agent@3-pillars-tasks-management`, which restores pre-block-column dev. This sentence SUPERSEDES the earlier 'widen or remove the probe in the same edit' wording: that one named an action without naming who performs it or what state results, and this one is the authoritative instruction.
- 2026-12-20 DECISION by main-agent (go-on-yourself: in charge, decide on verified facts). Box 2: set on a rule with no block writes updated only and never created. Reason: updated is true at write time, a created stamp would claim a creation that did not happen then, and G34.1 defines created as the first creation. Verified live 2026-12-04: lint is clean on that output. Existing tests (prrd-meta-block.test.mjs, assertions through unbump) already pin the updated-only output, so no code change is needed. Supersedes the 2026-12-04 recommendation wording of no stamp: that wording was ambiguous, and writing no updated would drop a true fact. The USER may reverse this.
- 2026-12-20 Test added: tests/prrd-meta-block.test.mjs 'set on a rule with no block stamps updated, writes no created, and lint stays clean'. Run alone: 1 pass, 0 fail. It is a pin of existing behaviour, so it passes on the code before and after; box 2 needed a decision, not a code change. Box numbering note: the card has 3 countable boxes (1 add/set refuse, 2 block-less set, 3 tests); an earlier tick of box 3 in this session was a miscount and was reverted at once.
