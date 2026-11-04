---
trdd-id: A56JNREB
title: move and set title act on an empty header when the card header does not parse
column: dev
status: tasked
created: 2026-11-04T16:02:37+0100
updated: 2026-11-04T16:10:43+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T16:02:37+0100
---

# move and set title act on an empty header when the card header does not parse

## Approval log

- 2026-11-04T16:02:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T16:03:30+0100 — column → dev. a worker is implementing the guard

## Problem

A card whose frontmatter does not parse (duplicate key, unterminated quote, line with no colon) is read as an EMPTY header by the write verbs: parseTrddFile (src/lib/trdd-store.ts:182, via readDocument in src/lib/pillar/store.ts:183-205) returns frontmatter {} and column "" with parseError set, and no write verb looks at parseError.
Matrix 2 (healthy twin vs duplicate-key twin, build bin/trddgrep, node 22.23.4): s1, column blocked with blocked-by [OPENKID1] (an open card), move todo: healthy exit 2 "Cannot leave blocked - still open"; broken exit 0, column -> todo, blocker ignored.
s2: column dev, release-via publish, eht [OPENKID1] open, box ticked, move complete: healthy exit 2 "has open npt/eht children"; broken twin was routed to the ARCHIVE path (without an identity it asks for one; with one, exit 0 and the card moved design/tasks/ -> design/archived/, "COMPLETE ... (from column none)").
s3: column dev, release-via publish, no children, move complete: healthy exit 0 and stays in design/tasks/; broken twin archives to design/archived/ because expectedZone({}) answers archived.
Code reading: advanceColumn reads trdd.frontmatter and trdd.column at trdd-store.ts:1254 (blocked-by on leaving blocked), :1284 (expectedZone), :1299 (completionGateRefusal; the npt/eht children come from the empty frontmatter), :1309/:1312 (entering blocked). The CLI move (src/scripts/trddgrep.mjs:1956 and :1981) calls expectedZone(targetColumn, card.frontmatter ?? {}) and picks the archive route from it. So the blocked-by gate, the open npt/eht completion gate and expectedZone are all skipped. s1 needs no identity (exit 0 from any caller); s2 and s3 reach the archive only for a caller holding an identity (--approver or an agent with AID_AUTH).
set title on such a card renames the file and sets title: but leaves the body H1 stale, because trdd.title is "" when the parse failed (healthy twin: H1 follows the new title).
Read verbs already refuse these cards (show exits 3, 'omitted - frontmatter does not parse'); write verbs exit 0. STRICT_PARSE_VERBS (trddgrep.mjs:325) is about stray argument tokens, not about refusing unparsed cards, despite listing set/append/move.
NOT reproduced: the claimed data loss (fields dropped by set, append, move). 28 runs (7 header variants x set, set title, append, move todo) all exited 0 with a diff holding only the intended change; unknown fields and the broken line stayed byte-identical. Reason: the writers are line-based (setFrontmatterField trdd-store.ts:334, appendToSection :519, migrateLegacyApprovalTier :920), not parse-and-reserialise. The defect is the skipped gates, not lost data.
Smallest fix candidate: one shared guard right after findTrdd in the write paths (advanceColumn, setTrddField, appendTrddSection, checkTrddBox, archiveTrdd) and in the CLI move at trddgrep.mjs:1916.
healthy twin s2 with --approver user (scratch corpus /tmp/3p-dataloss-repro, timeout 60): exit 2, stderr "trddgrep: REPRO001 has open npt/eht children: OPENKID1 — moving it to 'complete' would claim a completion its flock has not reached (a parent cannot reach complete until every child is terminal). Finish or close the children first, or record the successor with superseded-by / supersedes", the card stays in design/tasks/.

## Done when

- [ ] every write verb that reads the header refuses a card whose header does not parse: exit 2, a `trddgrep: could not run — ` line naming the id and the parse error, card byte-identical, no rename
- [ ] edit is the repair path: the refusal names the failing line and prints a ready-to-paste `trddgrep edit <id> --at-line N --expect '<broken line>' --replace '<fixed line>'`; a test runs an edit of that shape and the card then parses
- [ ] tests per verb for a duplicate key, an unterminated quote and a line with no colon (each asserts the refusal and a byte-identical card)
- [ ] regression: no unblock past an open blocker (s1)
- [ ] regression: no archive with an open eht child (s2)
- [ ] regression: no archive from an empty header (s3)
- [ ] fix is measured on each broken-header variant (dry-run and real); it is refused too if it rewrites or drops any header line
- [ ] check-box, the archive verb itself, and set blocked-by [] on a blocked card are covered
- [ ] a card with no closing ---, no frontmatter at all, a ---js fence, and a colon inside a value (title: a: b) are in the test matrix
- [ ] a refused verb writes no index entry (board and next unchanged)
- [ ] exit 2 also covers this refusal: recorded in the janitor contract (sent 2026-11-04)
