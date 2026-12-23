---
trdd-id: B0YBI1GC
title: lint demands a blocker probe on a card blocked only by a human decision
column: superseded
status: archived
created: 2026-12-07T14:14:00+0100
updated: 2026-12-23T03:24:14+0100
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
approval-datetime: 2026-12-07T14:14:00+0100
implementation-commits: [89aaccd, 4aa880e, 8d4e63d]
superseded-by: [8S2Q4MOA]
---

# lint demands a blocker probe on a card blocked only by a human decision

Found 2026-12-07 by the main agent in trddgrep validate: BLOCKED-WITHOUT-PROBE (error) fires on EYZBNSKR, ST0OLEZ4, WMCAMA8S, H4MWHRP0, WSJZJBMS, 3ADY4QB5 and DHFJ9WSD, whose only blocker is a decision: ref. A decision never auto-clears and has nothing to run, so the error cannot be fixed honestly. Related: TRDD-7V9JS39O (complete). Decide whether a decision-only park is exempt or needs a probe that checks for a recorded decision.

## Notes

- 2026-12-07 main agent: wider than decision-only parks. After set blocked-by parked NUXOGD66 (blocked by card ST0OLEZ4) and 8W8NR7S3 (blocked by card BKF4CA49), full validate reported BLOCKED-WITHOUT-PROBE on both. So every park that TRDD-8SX41SOY (in testing) makes automatically creates this error. A card blocker can be judged from the graph, so a probe should not be needed for it; options stay open for the decision kind.
- 2026-12-09 main agent, settled by reading src/lib/trdd-doctor.ts (emit at line 1454, PROBE_GATE_SINCE = 2026-08-27 so the finding is an error for cards updated since) and src/lib/trdd-graph.ts (blockedNotBlocked, unknownBlocker, danglingBlocker): BLOCKED-WITHOUT-PROBE fires on every parked card without blocker-probe and blocker-holds-if, whatever the blocker kind. The graph reports a card blocker that is missing or done (danglingBlocker), but NO rule reports a card blocker that resolves and stays open forever, and cross-project, gh: and decision: refs are never judged by the graph. So narrowing the rule for card refs would drop a check it does not replace and would relax an error gate against the owner standing order; it is NOT done.
- 2026-12-09 main agent, options that do not relax the gate: (A) set blocked-by and move to blocked also write a blocker-probe and blocker-holds-if for local card refs (a trddgrep show recipe whose output says the card is still open), and clear them when the park ends; (B) leave the rule and accept the error on each automatic park. A needs a design step (what trddgrep show prints, how the probe is run) before code. decision: refs need the owner (7V9JS39O left a warn spelling; the code gives an error). TRDD-8SX41SOY and TRDD-UALRVLPL stay held on this card, and their acceptance (no blocker finding after a successful set) covers local card refs only until the decision-ref route is chosen.
- 2026-12-09 main agent, correction after review: (1) the claim that no rule reports a card blocker that stays open was re-checked by a regex over src for stalled, abandon, longOpen, BLOCKER-STALE and STALE-COLUMN plus a read of the doctor rule list; found none, and STALE-COLUMN is about a column lagging the STATE prose, not about blockers. It is an absence claim from searches, not proof. (2) TRDD-7V9JS39O (2026-12-03) records BLOCKED-WITHOUT-PROBE as a WARN beside BLOCKER-DECISION-PENDING on its probed bundle, while the code at src/lib/trdd-doctor.ts:1451 gives an error for cards updated since 2026-08-27; the two are NOT reconciled, so which severity a decision park gets today is unverified. (3) Option A is unchecked: what trddgrep show prints, and whether a not-match probe on it fails closed, are not read. (4) TRDD-8SX41SOY and TRDD-UALRVLPL stay in testing: their code is committed and tested, only their acceptance (no blocker finding after a successful set) is unmet because of this card; parking them with blocked-by would raise the very error this card is about.
- 2026-12-20 main agent, design step for option A (no code yet): when a verb parks a card on LOCAL card refs only, the same write adds two header fields and the clear path removes them. Probe: 'trddgrep show <blocker-id> --porcelain', which prints one TAB line path, id, column, zone, title (read on the scratch run today: the child's own line printed that shape). Holds-if: not-match:<TAB>(complete|completed|cancelled|superseded|published|live)<TAB>, so the block holds while the blocker is open, and a blocker that no longer resolves (empty stdout) also holds, which lint's dangling-blocker rule reports separately. Several blockers: one probe per card cannot express 'all done', so the first version covers a SINGLE card ref and leaves multi-ref and decision/gh refs as today (error stays, the owner decision on those is untouched). Write points found in src/lib/trdd-store.ts by a search for pre-block-column: lines 1555 to 1672 (advanceColumn), 2145 to 2157 and 2418 to 2510 (the set and edit paths); each must also clear the two fields when pre-block-column is cleared. Unverified and owed before code: the exact grammar of blocker-holds-if match: values and whether TAB inside a regex is accepted (read the doctor parser around line 1451), whether lint accepts a probe whose argv names the plugin's own CLI by bare name, and the tests (one per write point plus a clear). The change relaxes nothing: the error rule is untouched; it only gives the automatic park what the rule asks for. Moved to todo with this plan; no code written.
- 2026-12-20 grammar read (src/lib/trdd-doctor.ts 1429 to 1500 and line 332): the doctor checks only that blocker-probe and blocker-holds-if are present, then that holds-if matches /^(exit-0|exit-nonzero|match:\S.*|not-match:\S.*)$/ (BLOCKER-PROBE-BAD-PREDICATE otherwise), and that a match: predicate has a canary (BLOCKER-PROBE-NO-CANARY); it NEVER runs the probe and does not read the argv. CORRECTION of the design note above: a regex that starts with a TAB is refused (the first character after the colon must be non-space), so the predicate is written with the escape, not the character: not-match:\s(complete|completed|cancelled|superseded|published|live)\s. A bare CLI name in the argv is accepted, since the argv is not parsed. Still unverified: that the probe, run by an agent, prints the porcelain line in that shape for a card in each zone, and the tests. The unverified-grammar part is now settled; the card stays in todo.
- 2026-12-20: a sonnet-worker was started on option A. It may change only src/lib/trdd-store.ts, src/lib/trdd-graph.ts, tests/blocker-auto-probe.test.mjs and the rebuilt bundles; limits 25 minutes and 40 tool calls, self-enforced. The holds-if uses the tab escape, not a whitespace class. The written fields satisfy the doctor's presence check only: the doctor never runs a probe, so an agent must run it. This settles the single local ref case only.
- 2026-12-22 correction: the committer of 89aaccd and 68f1afb is known. Both carry the line Auto-commit: claude-autocommit, written by an auto-commit tool on this machine, not by a worker.

## Results

- 2026-12-20: option A built. Commit 89aaccd (code and tests; committer not known, the worker reported it committed nothing) plus a test commit with a negative control and an archive-path test. tests/blocker-auto-probe.test.mjs: 10 pass, 0 fail, read by me. Build, check:bundles and typecheck exit 0. Real porcelain row read: path, id, column, zone, title, so field 3 is the column.
- 2026-12-23: a park on several local cards writes a probe too, commit 4aa880eb. The probe is trddgrep lint <parked card> --rule BLOCKER-RELEASED --porcelain, and the block holds unless that finding is printed. Run on scratch cards: it spoke only when both blockers were complete or published, and was silent for one open, failed, blocked, cancelled, superseded or missing blocker, for a list with an issue or a decision, and for an unknown card. trddgrep why was rejected: it prints one sentence for done, missing and external. 29 of 29 tests in the four blocker files pass; three were red before the change. OPEN on this card: a park on a decision, an issue or a card of another project still gets no probe and lint still reports an error; the three decision cards of this board carry probes written by hand.
- 2026-12-23 correction: the hold pattern for several blockers now names the parked card. A bare trddgrep on the PATH may be the ai-maestro copy, which ignores the id of lint and lists every released card; the first pattern held there only because that copy prints no tabs. Seen on this machine; a test with a second released card was red before.

## Approval log

- 2026-12-07T14:14:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T17:31:37+0100 — column → todo by main-agent@3-pillars-tasks-management. design step for option A recorded, unverified points listed, code follows.
- 2026-12-23T01:53:11+0100 — column → dev. two of its parts are built; decisions, issues and cards of other projects are left.
- 2026-12-23T03:24:14+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the fields it is about are retired by the order of the USER of 2026-12-23.
