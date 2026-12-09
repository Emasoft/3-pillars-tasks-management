---
trdd-id: B0YBI1GC
title: lint demands a blocker probe on a card blocked only by a human decision
column: backburner
status: tasked
created: 2026-12-07T14:14:00+0100
updated: 2026-12-09T06:15:18+0100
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
---

# lint demands a blocker probe on a card blocked only by a human decision

Found 2026-12-07 by the main agent in trddgrep validate: BLOCKED-WITHOUT-PROBE (error) fires on EYZBNSKR, ST0OLEZ4, WMCAMA8S, H4MWHRP0, WSJZJBMS, 3ADY4QB5 and DHFJ9WSD, whose only blocker is a decision: ref. A decision never auto-clears and has nothing to run, so the error cannot be fixed honestly. Related: TRDD-7V9JS39O (complete). Decide whether a decision-only park is exempt or needs a probe that checks for a recorded decision.

## Notes

- 2026-12-07 main agent: wider than decision-only parks. After set blocked-by parked NUXOGD66 (blocked by card ST0OLEZ4) and 8W8NR7S3 (blocked by card BKF4CA49), full validate reported BLOCKED-WITHOUT-PROBE on both. So every park that TRDD-8SX41SOY (in testing) makes automatically creates this error. A card blocker can be judged from the graph, so a probe should not be needed for it; options stay open for the decision kind.
- 2026-12-09 main agent, settled by reading src/lib/trdd-doctor.ts (emit at line 1454, PROBE_GATE_SINCE = 2026-08-27 so the finding is an error for cards updated since) and src/lib/trdd-graph.ts (blockedNotBlocked, unknownBlocker, danglingBlocker): BLOCKED-WITHOUT-PROBE fires on every parked card without blocker-probe and blocker-holds-if, whatever the blocker kind. The graph reports a card blocker that is missing or done (danglingBlocker), but NO rule reports a card blocker that resolves and stays open forever, and cross-project, gh: and decision: refs are never judged by the graph. So narrowing the rule for card refs would drop a check it does not replace and would relax an error gate against the owner standing order; it is NOT done.
- 2026-12-09 main agent, options that do not relax the gate: (A) set blocked-by and move to blocked also write a blocker-probe and blocker-holds-if for local card refs (a trddgrep show recipe whose output says the card is still open), and clear them when the park ends; (B) leave the rule and accept the error on each automatic park. A needs a design step (what trddgrep show prints, how the probe is run) before code. decision: refs need the owner (7V9JS39O left a warn spelling; the code gives an error). TRDD-8SX41SOY and TRDD-UALRVLPL stay held on this card, and their acceptance (no blocker finding after a successful set) covers local card refs only until the decision-ref route is chosen.
- 2026-12-09 main agent, correction after review: (1) the claim that no rule reports a card blocker that stays open was re-checked by a regex over src for stalled, abandon, longOpen, BLOCKER-STALE and STALE-COLUMN plus a read of the doctor rule list; found none, and STALE-COLUMN is about a column lagging the STATE prose, not about blockers. It is an absence claim from searches, not proof. (2) TRDD-7V9JS39O (2026-12-03) records BLOCKED-WITHOUT-PROBE as a WARN beside BLOCKER-DECISION-PENDING on its probed bundle, while the code at src/lib/trdd-doctor.ts:1451 gives an error for cards updated since 2026-08-27; the two are NOT reconciled, so which severity a decision park gets today is unverified. (3) Option A is unchecked: what trddgrep show prints, and whether a not-match probe on it fails closed, are not read. (4) TRDD-8SX41SOY and TRDD-UALRVLPL stay in testing: their code is committed and tested, only their acceptance (no blocker finding after a successful set) is unmet because of this card; parking them with blocked-by would raise the very error this card is about.
## Approval log

- 2026-12-07T14:14:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
