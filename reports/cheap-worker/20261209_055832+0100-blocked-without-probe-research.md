# BLOCKED-WITHOUT-PROBE research (read-only)

Repo: /Volumes/EmaUITEK4TBSSD/Code/3-pillars-tasks-management. No repo file edited. Sources: src/lib/*.ts, design/archived card 7V9JS39O.

## 1. Emit site (only one)
- src/lib/trdd-doctor.ts:1454 `rule: 'BLOCKED-WITHOUT-PROBE'`; `add({` at 1453; `severity: sev` 1455; `id` 1456.
- Enclosing fn lintCorpus, trdd-doctor.ts:557-1889.
- Gate block 1409-1452: comment 1409-1443; `parked` 1444; `if (parked)` 1445; reads probe/holds/canary 1446-1448; `day` 1449; `sev` 1451; empty check `if (probe === '' || holds === '')` 1452.
- trdd-doctor.ts:120 is the rule-code list only, not an emit.

## 2. FIRES when ALL hold
1. Not archived: `archived = c.zone === 'archived'` (1385); `parked` requires `!archived` (1444).
2. Parked, any one of:
   a. `column: blocked`;
   b. `allBlockers.length > 0` (1381) = localRefList('blocked-by') + externalRefList + decisionRefList (1376-1378);
   c. parkReason() !== null (trdd-vocabulary.ts:464-478): `review-after:` day > today, or label `hub-blocked` / `fleet-ask`. Labels alone suffice, no blocked-by needed.
   Ref kinds in blocked-by (trdd-graph.ts:231 classifyBlockerRef): `gh:owner/repo#n` → external-issue; `<proj>:TRDD-<id8>` → cross-project; `decision:<who>` → decision; ANY other text (free text, typo) → 'local' (default return). localRefList (trdd-graph.ts:269-275) keeps 'local' refs after normalizeTrddRef + filter(Boolean); normalizeTrddRef NOT read, so free text that normalizes to '' would drop out. Otherwise all four kinds count as blockers and fire.
3. `blocker-probe` empty OR `blocker-holds-if` empty after trim (1446-1447, check 1452).
4. Severity (1451): `error` if `updated:` missing/unparseable OR day >= PROBE_GATE_SINCE '2026-08-27' (trdd-doctor.ts:326); else `warn`.

## 3. Does NOT fire / what suppresses it
- Archived zone, any column.
- Unparked: column != blocked AND blocked-by empty AND no future review-after AND no hub-blocked/fleet-ask label.
- Suppressed ONLY by non-empty `blocker-probe:` AND non-empty `blocker-holds-if:`. Presence check only; probe is never executed.
- `unblock-when:` does NOT suppress it: this check never reads it.
- `blocker-probe-canary:` is NOT needed for this rule. It is checked later in the else-if chain: `match:` without canary gives BLOCKER-PROBE-NO-CANARY instead.
- Holds not matching BLOCKER_HOLDS_IF_RE (trdd-doctor.ts:329) gives BLOCKER-PROBE-BAD-PREDICATE (error) instead, only when probe and holds are both present.
- Decision-only blocker: NOT exempt. Parked, so it fires unless probe+holds present.

## 4. unblock-when (src/, TS and JS)
- Parse: trdd-doctor.ts:2149-2161 `unblockWhenTrddRefs` reads ONLY kind `trdd:` (string `trdd: X` or object `{trdd: ...}`). Other kinds ignored. Caller `cardReferences` (2164-2169), feeds referenceNeighbourhood.
- Lint: trdd-doctor.ts:1498 rule `UNBLOCK-WHEN-INACTIVE` (warn; `if` at 1496). Fires when column != blocked and unblock-when non-empty.
- Writers: NONE in src. No function writes `unblock-when:`.
- Evaluator: NONE in src. Search `unblock-when|unblockWhen|evaluateUnblock` over src --lang javascript: 0 hits in 3 files.
- Predicate kinds in src: only `decision:` as a class (trdd-graph.ts:231; comments trdd-vocabulary.ts:562-568, trdd-graph.ts:249). trdd:, issue:, file:, log:, date: appear only in comments (trdd-doctor.ts:2143, 2203).
- Rules file names the evaluator as the janitor's trdd-drift.py::evaluate_unblock_when. That is outside this repo, NOT inspected.
- One tldr search output was cut by a hook (32 lines). Full output re-read from a reports_dev scratch file (deleted): no further parsers.

## 5. Park path (set / move)
- `set <id> blocked-by`: setTrddField trdd-store.ts:1641-1887. Branch trdd-store.ts:1851-1872: `field === 'blocked-by' && column !== 'blocked' && !TERMINAL_DONE && blockedByRefs(...) > 0` calls advanceColumn(designDir, id, 'blocked', { iso, note }) at 1859. Refused or throw: writes `before` back. Card already `blocked`: branch skipped, field written only.
- advanceColumn trdd-store.ts:1282-1506 (full body re-read). Entry gates, in the `column === 'blocked'` block after the NPT gate: enteringRefs empty AND not isParkedByOtherForm → 3P-KAN-06 refusal; closedBlockerRefs refusal (TRDD-UALRVLPL, dynamic import of trdd-graph); sets `pre-block-column` only if empty.
- Writes (one string, one atomicWriteSync): column, updated (= opts.iso), approval fields, status (if absent), pre-block-column (entry), blocked-by '[]' plus remove pre-block-column (clearBlockedBy only), remove verdict-token, approval-log line.
- Opts: iso, note, approver, clearBlocker, approval{judge}. No slot for unblock-when, blocker-probe or blocker-holds-if.
- Entry does NOT check probe fields. Exit does NOT remove unblock-when or probe fields (clearBlockedBy touches only blocked-by and pre-block-column). Confirmed on full re-read.
- ANSWER: YES, feasible. advanceColumn already setFrontmatterField's several fields into one string before one atomicWriteSync, so an `unblock-when:` line could join the same write. Needs a new advanceColumn opt and a new argument from setTrddField's branch (which passes only iso and note). Neither exists today.
- Consequence: a park via set/move stamps updated = now (>= 2026-08-27), so lint gives BLOCKED-WITHOUT-PROBE severity error until probe+holds are added. The park itself is accepted; entry does not check the probe.

## 6. Card 7V9JS39O (archived; column complete; archived 2026-12-03)
- Settled: `blocked-by: [decision:<who>]` is non-local, never resolved to a fake id. WARN GRAPH-DECISION-BLOCKER, not ERROR GRAPH-UNKNOWN-BLOCKER.
- Malformed decision ref (empty after colon): own WARN.
- BLOCKED-WITHOUT-BLOCKER NOT raised when the only blocker is a decision.
- Card names, for a decision-only blocked card, remaining WARNs: BLOCKED-WITHOUT-PROBE, BLOCKER-DECISION-PENDING, GRAPH-DECISION-BLOCKER ("intended decision-blocker reporting").
- Verified 2026-12-01 on pinned bundle blob 6c9ba943…; re-probed 2026-12-03 on shipped bundle. Issue #13 open per card. GRAPH-DEPTH1 half is a separate rule, not addressed.
- DISCREPANCY (unverified): card says BLOCKED-WITHOUT-PROBE is WARN. Code gives error when updated >= 2026-08-27 (trdd-doctor.ts:1451). The card's WARN holds only if its probe test card had updated < 2026-08-27, or its bundle differs from src. Test card and bundle not read.

## Caveats added by the main agent, 2026-12-09
The advanceColumn conclusions come from a read the harness review called partly truncated; the completion and npt gate helpers were not opened. Line numbers other than the emit site (trdd-doctor.ts:1454) and PROBE_GATE_SINCE (trdd-doctor.ts:326) are approximate. The WARN-versus-error remark on TRDD-7V9JS39O is unverified.
