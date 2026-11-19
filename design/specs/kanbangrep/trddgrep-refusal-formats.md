---
title: trddgrep refusal message formats
card: TRDD-JWJNKL5S
plan: design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md (K12, feeds "Test every refusal message and exit code")
status: review
---

# trddgrep refusal message formats

Source of truth: `src/scripts/trddgrep.mjs` (T), with the lib modules it calls. Abbreviations: `T` = src/scripts/trddgrep.mjs, `S` = src/lib/trdd-store.ts, `I` = src/lib/trdd-identity.ts, `C` = src/lib/pillar/cli.ts, `P` = src/lib/pillar/stdio.ts. Every line is copied from source; `<x>` marks a placeholder, `<JSON x>` a `JSON.stringify` value. `—` is the em dash in the source. "stderr" means `console.error`, "stdout" means `console.log`. Exit codes are the `process.exit` value at the same site.

## Table: one row per message format

| # | Format | Exit | Stream | Verb(s) | Source |
|---|---|---|---|---|---|
| 1 | `trddgrep: <name> given twice` | 2 | stderr | any verb given `--design-dir`, `--limit`, `--column`, `--min-severity`, `--rule`, `--path` twice | T:146 (takeFlag) |
| 2 | `trddgrep: <name> needs a value` | 2 | stderr | same flags as 1, missing value or `--name=` | T:153, T:160 |
| 3 | `trddgrep: <msg> — usage: <usage>` | 2 | stderr | parseVerbArgs callers: `set`, `append`, `check-box`, `move`, `archive`, `fix`, `edit`, and `show`, `why`, `unblocks` (via need()); the NO_POSITIONAL_VERBS loop (T:482) for `lint`, `validate`, `doctor`, `index-verify`, `next`, `roots`, `env` | T:196 (fail in parseVerbArgs). `<msg>` is one of: `<name> needs a value` (T:220); `<name> given twice on \`<verb>\`` (T:221); `unrecognised option <token> on \`<verb>\`` (T:225); `` `<verb>` is missing <positionals> `` (T:230); `unrecognised argument(s) on \`<verb>\`: <tokens>` (T:231). `<usage>` is the MUTATING_VERB_USAGE line (T:397) or `trddgrep <cmd> [switch]…` |
| 4 | `trddgrep: could not run — <message>` (prefix `STALE ` when the error is a StaleDocumentError) | 2 | stderr | any verb; an uncaught exception, including the corpus assertion `assertDesignDir` (S:144) | T:80, T:82 (uncaughtException handler). `TRDD_DEBUG` also prints the stack (T:81) |
| 5 | `trddgrep: --design-body and --no-design-body are mutually exclusive — pass one` | 2 | stderr | global | T:285-286 |
| 6 | `trddgrep: --design-body narrows which prose \`show\` and the ranked search read; it has no meaning on \`<cmd>\`` (`--no-design-body` in place of `--design-body` when that flag was given) | 2 | stderr | every verb in CORPUS_VERBS or MUTATING_VERB_USAGE except `show` | T:444-448 |
| 7 | `trddgrep: --json is the \`show <id> --json\` output; it has no meaning on \`<cmd>\`` | 2 | stderr | any verb except `show` | T:454-455 |
| 8 | `trddgrep: show --json prints the whole card as one object — it cannot be combined with --porcelain, --design-body or --no-design-body` | 2 | stderr | `show` | T:458-459 |
| 9 | `trddgrep: --limit takes a non-negative integer (0 = no limit), not <JSON value>` | 2 | stderr | board and every list verb | T:501-504 |
| 10 | `trddgrep: --min-severity takes <SEVERITIES joined by \|>, not <JSON value>` | 2 | stderr | `validate`, `lint`, `doctor` | T:545-546 |
| 11 | `trddgrep: --rule takes a comma list of rule codes with no empty entry, not <JSON value>` | 2 | stderr | `validate`, `lint`, `doctor` | T:552-553 |
| 12 | `trddgrep: --rule: unknown rule code(s) <codes> — valid codes (LINT_RULE_CODES in lib/trdd-doctor.ts): <sorted codes>` | 2 | stderr | `validate`, `lint`, `doctor` | T:557-561 |
| 13 | `trddgrep: could not run — unknown option <flag> — see \`trddgrep help\`` | 2 | stderr | any verb not in STRICT_PARSE_VERBS (T:422-423); the bare ranked search (T:2296-2297) | T:422-423, T:2296-2297 |
| 14 | `trddgrep: put the verb first — \`trddgrep edit <id> <flag> …\`; the edit flags follow it.` | 2 | stderr | an edit flag (`--at-line`, `--expect`, `--replace`, `--allow-empty-replace`, `--expect-blank`) given as the first token | T:350-353 |
| 15 | (no text) local-scope write refused | 2 | none | `fix`, STRICT_PARSE_VERBS, `index-verify --repair` when the start is under `.claude/local` with no boundary | T:599-601. Silent exit, no stderr line |
| 16 | `trddgrep: no design/ found from <cwd> up to git toplevel <boundary>` | (see 4) | stderr | any verb except `env`, when no corpus exists. Printed, then the corpus assertion fails into row 4 | T:593 |
| 17 | `trddgrep: start <cwd> is under .claude/local (LOCAL scope); no walk-up to the project design/` | (see 4) | stderr | any verb except `env` | T:596 |
| 18 | `trddgrep: <id> omitted — frontmatter does not parse: <abs path> — <one-line parse error>` | 3 | stderr | list verbs (board, search, validate-like read) via `exitPartial`; `show`, `why`, `unblocks` via `exitUnparsed` | T:655-656 (unparsedLine), T:658-661 (exitPartial, exit 3), T:663-665 (exitUnparsed, exit 3); end-of-run calls T:2358, T:2384 |
| 19 | `could not run — <verb> refused, nothing written: <id> frontmatter does not parse (<one-line parse error>) — <tail>` followed by a newline and the repair hint. `<tail>` is `repair it by hand (see below)` or `only \`trddgrep edit\` (guarded line replace) can repair it`. For a language fence the tail is replaced by ` — <repair hint>`. Printed as `trddgrep: ${…}` | 2 | stderr | `fix` (T:718-719), `move` (T:1887-1888), `archive` (T:2058-2059) | S:241-251 (unparsedCardRefusal), S:288 (unparsedRepairHint) |
| 20 | `trddgrep: no TRDD with id '<id>' in either root` | 1 | stdout (C.r, colour) | `show`, `why`, `unblocks` (via `need()`), and `fix` | T:823-824 (need), T:708-709 (fix) |
| 21 | `trddgrep: no TRDD at path '<path>'` (printed as `\nno TRDD at path '<path>'\n`, stdout) | 1 | stdout (C.r) | `fix --path`, path missing or no card at that path | T:696-697, T:701-702 |
| 22 | `  …the file moved mid-command (a concurrent git mv) — re-run` (stdout) | 0 (3 if an omitted card) | stdout | `show` (body read) | T:1086, T:1177 (both in case `show`; `break` leaves the switch, then T:2384 runs) | |
| 23 | `trddgrep: <id> moved mid-command (a concurrent git mv) — re-run` | 2 | stderr | `show --json` (read/parse race) | T:1111-1112, T:1129-1130 |
| 24 | `trddgrep: <id> has no design body — the file carries no <!-- @trdd:design-body --> divider (plain \`show <id>\`, with no flag, prints the whole body)` | 1 | stderr | `show --design-body` | T:1091-1095 |
| 25 | `trddgrep: scanned 0 TRDDs under <designDir> — refusing to certify a corpus it never read` | 2 | stderr | `lint`, `validate` | T:1309-1312 |
| 26 | `trddgrep: usage: index-verify --repair --take-over-foreign (--take-over-foreign is only valid together with --repair)` | 2 | stderr | `index-verify` | T:1374-1375 |
| 27 | `trddgrep: --repair is per-corpus (it needs the corpus path); --all is detect-only` | 2 | stderr | `index-verify --all --repair` | T:1378-1379 |
| 28 | `trddgrep: <err.message>` (code `sqlite-unavailable`) or `trddgrep: cannot load the index verifier — <err.message>` | 2 | stderr | `index-verify` | T:1392-1397 |
| 29 | `trddgrep: <err.message>` (indexFileFor cannot place the index file) | 2 | stderr | `index-verify` | T:1456-1457 |
| 30 | `trddgrep: no index for this corpus (<decision.reason>); nothing to repair` | 2 | stderr | `index-verify --repair` | T:1478-1479 |
| 31 | `<basename>: busy — another writer holds it; retry` | 2 | stderr | `index-verify --repair` | T:1496-1497 |
| 32 | `<basename>: the index changed while it was being taken over (another process replaced or re-created it); stop any other process using this index (…), then retry` | 2 | stderr | `index-verify --repair --take-over-foreign` | T:1503-1504 |
| 33 | `<basename>: built by another trddgrep binary (stamp <theirs>, ours <SCHEMA_DIGEST>) — rerun with --repair --take-over-foreign to delete and rebuild it; first stop any other process…` | 2 | stderr | `index-verify --repair` | T:1508-1511 |
| 34 | `trddgrep: unrecognised argument(s) on \`new\`: <tokens> — see \`trddgrep help\`` | 2 | stderr | `new` | T:1634-1636 |
| 35 | `trddgrep: \`new\` needs --title (and --task-type); see \`trddgrep help\`` | 2 | stderr | `new` | T:1639-1640 |
| 36 | `trddgrep: \`new\` needs --task-type (feature\|bugfix\|refactor\|docs\|infra\|security\|artifact\|spike\|audit)` | 2 | stderr | `new` | T:1643-1644 |
| 37 | `trddgrep: refusing to create — a card cannot be created blocked: \`new\` cannot record a blocker, so the card would be blocked on nothing. Create it in another column, then \`trddgrep set <id> blocked-by "[<blocker-id>]"\` and \`trddgrep move <id> blocked\`` | 2 | stderr | `new --column blocked` | T:1654-1659 |
| 38 | `trddgrep: refusing to create — <who.error>` (three forms, I:50, I:54, I:60) | 2 | stderr | `new` | T:1673-1674; I:50 `<flag> <JSON value> is not an identity — use <TRDD_IDENTITY_FORMS>`; I:54 `<flag> <mismatch>`; I:60 `no <flag> given and this corpus has no project-id in its PRRD to derive \`main-agent@<project-id>\` from — pass <flag> (<TRDD_IDENTITY_FORMS>)`. `<TRDD_IDENTITY_FORMS>` is `` `user` \| `main-agent@<project-id>` \| `<agent-name>#<agent-uuid>` `` (src/lib/trdd-vocabulary.ts:537) |
| 39 | `trddgrep: refusing to create — --assignee <mismatch>` | 2 | stderr | `new --assignee` | T:1681-1682; mismatch text I:34: `` `<value>` names project "<p>", but this corpus's PRRD project-id is "<id>" — use `main-agent@<id>` `` |
| 40 | `trddgrep: refusing to create — <err.message>` (from createTrdd) | 2 | stderr | `new` | T:1700-1701 (each createTrdd throw is rows 102-117) |
| 41 | `trddgrep: refusing to leave an invalid TRDD — created and REMOVED <file>:` then one line `  • <violation>` per violation | 2 | stderr | `new` (post-write gate; the file is deleted) | T:1719-1721 (violation texts are rows 82-94) |
| 42 | `trddgrep: refusing to set <field> — <JSON value> is not an identity — use <TRDD_IDENTITY_FORMS> (ai-maestro#168)` | 2 | stderr | `set` (fields created-by, current-owner, assignee, approval-judge) | T:1760-1761 |
| 43 | `trddgrep: refusing to set <field> — <mismatch>` | 2 | stderr | `set` (identity fields) | T:1766-1767 |
| 44 | `trddgrep: <res.error>` | 1 when `res.status` is 404, else 2 | stderr | `set` | T:1773-1774; S:1597-1729 texts (table in section below) |
| 45 | `trddgrep: \`check-box\` needs an id and a 1-based box number — \`trddgrep check-box <id> 3 [--uncheck]\`` | 2 | stderr | `check-box` | T:1832-1833 |
| 46 | `trddgrep: <res.error>` | 1 only when status is 404 AND the error matches `/TRDD not found/`; otherwise 2 (so `no acceptance box` with status 404 exits 2) | stderr | `check-box` | T:1840-1841; S:1891-1921 |
| 47 | `trddgrep: <res.error>` (append) | 1 when status 404, else 2 | stderr | `append` | T:1810-1811; S:1826-1880 texts (table below) |
| 48 | `trddgrep: no TRDD <JSON id> under <designDir>` | 1 | stderr | `move` | T:1879-1880 |
| 49 | `trddgrep: <unparsedMove>` | 2 | stderr | `move` | T:1887-1888 (row 19 form) |
| 50 | `trddgrep: <JSON column> is not a ratified column — one of: <VALID_COLUMNS joined by space>` | 2 | stderr | `move` | T:1891-1892 |
| 51 | `trddgrep: refusing to move — <r.error>` | 2 | stderr | `move` (approver identity) | T:1903-1904; I:50, I:54, I:60 forms (row 38) |
| 52 | `trddgrep: moving a card BACK to column 'proposal' is not a supported transition — a card that left proposals/ was approved, and un-approving it is a governance decision, not a move` | 2 | stderr | `move <id> proposal` | T:1950-1951 |
| 53 | `trddgrep: <card.id> is a proposal — approve it first with \`trddgrep move <id> planned\`, then advance it to <targetColumn>` | 2 | stderr | `move` from proposals/ to a column other than `planned` | T:1960-1961 |
| 54 | `trddgrep: <res.error>` (move) | 1 when status 404, else 2 | stderr | `move` | T:1969-1970; S:1171-1420 texts (table below) |
| 55 | `trddgrep: could not resolve path '<target>'` | 2 | stderr | `archive <path>` | T:2017-2018 |
| 56 | `trddgrep: '<target>' is not inside <designDir>/{<zones>} — refusing to archive a path outside the corpus` | 2 | stderr | `archive <path>` | T:2024-2025 |
| 57 | `trddgrep: '<target>' is not a TRDD file` | 2 | stderr | `archive <path>` | T:2029-2030 |
| 58 | `trddgrep: more than one file carries id <ID> — refusing to archive (irreversible, never picks one): <files>` | 2 | stderr | `archive` | T:2046-2047 |
| 59 | `trddgrep: no TRDD <JSON target> under <designDir>` | 1 | stderr | `archive` | T:2050-2051 |
| 60 | `trddgrep: <unparsedArchive>` | 2 | stderr | `archive` | T:2058-2059 (row 19 form) |
| 61 | `trddgrep: --as must be one of <ARCHIVABLE_STATES joined by " \| "> (got '<asState>'). To archive a failed card, omit --as — it is archived as-is, keeping 'failed' (definitive).` | 2 | stderr | `archive --as` | T:2073-2074 |
| 62 | `trddgrep: refusing to archive — <who.error>` | 2 | stderr | `archive` | T:2080-2081 (I forms, row 38) |
| 63 | `trddgrep: <outcome.error>` | 1 when status 404, else 2 | stderr | `archive` | T:2094-2095; S:1936-2040 texts (table below) |
| 64 | `trddgrep: could not run — invalid search pattern: <err.message>` | 2 | stderr | ranked search | T:2308-2309 |
| 65 | `no TRDD matches /<pattern>/i` plus optional phrase hint (stdout; nothing printed under `--porcelain`) | 1 (3 when an unparseable card was omitted) | stdout | ranked search | T:2356, T:2358-2359 |
| 66 | `… and <n> more (narrow the pattern)` | 0 (notice) | stderr | ranked search | T:2367 |
| 67 | `trddgrep: could not run — stdout: <message>` (stdout write error other than EPIPE) | 2 | stderr | every verb (via makeStdioPipeSafe, `P`) | P:60-61; T:51-52 (`makeStdioPipeSafe('trddgrep')`) |
| 68 | (no text) EPIPE, reader hung up | 141 | none | every verb | P:56 |
| 69 | `BLOCKED trddgrep: <msg>` (GuardedEditError) | 2 | stderr | `edit` (verb reached through C:1557) | C:975-976 (`<msg>` from edit-guard, not read) |
| 70 | `STALE trddgrep: <msg>` (StaleDocumentError; text is row 118) | 2 | stderr | `edit` | C:968-969 |
| 71 | `trddgrep: could not run — <msg>` (any other error, including UsageError thrown in runPillarEdit) | 2 | stderr | `edit` | C:978-980 |
| 72 | `edit needs an id — \`trddgrep edit <id> --expect X --replace Y\`` | 2 (via 72) | stderr | `edit` without id | C:994-996 (UsageError) |
| 73 | `edit needs at least one --expect/--replace pair (see \`trddgrep help\`)` | 2 (via 72) | stderr | `edit` | C:997-999 |
| 74 | `edit #<n> needs --at-line (a <kind.label> record spans the whole document)` | 2 (via 72) | stderr | `edit` | C:1053-1055 |
| 75 | `edit #<n> is missing --expect (or --expect-blank, for a line that carries no content)` | 2 (via 72) | stderr | `edit` | C:1057-1059 |
| 76 | `edit #<n> is missing --replace` | 2 (via 72) | stderr | `edit` | C:1061 |
| 77 | `edit #<n> uses --expect-blank, which only DELETES a line; it cannot replace it. To REPLACE a line, read it and pass its text as --expect.` | 2 (via 72) | stderr | `edit` | C:1066-1069 |
| 78 | `edit #<n> uses --expect-blank with an empty --replace, which DELETES the line. An empty value is what a failed command substitution produces, so it is refused unless you pass --allow-empty-replace on that edit` | 2 (via 72) | stderr | `edit` | C:1072-1077 |
| 79 | `edit #<n> has an empty --replace, which deletes the matched text. An empty value is what a failed command substitution produces, so it is refused unless you pass --allow-empty-replace on that edit` | 2 (via 72) | stderr | `edit` | C:1083-1087 |
| 80 | `trddgrep: no <kind.label> record <JSON id> under <root>` | 1 | stderr | `edit` | C:1038-1039 |
| 81 | `trddgrep: <rec.parseError>` (language fence refusal) | 2 | stderr | `edit` | C:1043-1045 |
| 82 | `no frontmatter block — a TRDD without frontmatter is invisible to every board query` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | src/lib/pillar/trdd-candidate.ts:308 (validateTrddCandidate) |
| 83 | `no \`column:\` — the board has no state to place this card in` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:314 |
| 84 | `column <JSON value> is not one of the ratified values (<VALID_COLUMNS joined by space>)` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:317-318 |
| 85 | `column '<column>' belongs in design/<want>/ but this file is in design/<zone>/ — move it with \`trddgrep move\`, which does the column edit and the \`git mv\` as one operation` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:324-326 |
| 86 | `status: may not hold the pipeline value <JSON> — pipeline state lives in a TRDD's column:, never in status:` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:335-336 |
| 87 | `status <JSON> is not a life stage (<TRDD_STATUSES joined by space>)` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:345 |
| 88 | `status '<status>' belongs in design/<home>/ but this file is in design/<zone>/` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:348 |
| 89 | `trdd-id <JSON value> is not 8-char UPPERCASE base36 — uppercase is load-bearing: macOS and Windows filenames are case-insensitive, so a lowercase id can fold onto an existing one` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:354-356 |
| 90 | `title contains a colon — it breaks grep-first flow-style frontmatter parsing` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:360 |
| 91 | `<created\|updated\|approval-datetime>: <JSON value> is not ISO 8601 with a local offset (YYYY-MM-DDTHH:MM:SS±HHMM) — a bare or \`Z\` stamp sorts the board wrong` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:366-368 |
| 92 | `"blocked-by" carries a MALFORMED decision ref (<JSON entry>) — no text after the colon, so it names nobody. Write \`decision:<who>\` (who owes the decision). A decision never auto-clears, so a malformed one leaves the card blocked forever` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | src/lib/trdd-vocabulary.ts:724 (decisionBlockerViolation) |
| 93 | `"blocked-by" would be empty while column is "blocked" — a blocked card must name its blocker. To unblock it, use \`trddgrep move <id> <col> --clear-blocker\`, which clears blocked-by and moves the card out of blocked in one transition` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | src/lib/trdd-vocabulary.ts:759 (blockedWithoutBlockerViolation) |
| 94 | `min-approval-requirement <JSON value> is not a governance title (<AUTHORITY_RANK keys joined by space>)` | 2 | stderr | `new` (T:1719-1721), `set` (joined line, T:1654 → T:1773-1774), `edit` (inside row 120); `move` and `archive` do not call this gate | trdd-candidate.ts:392-393 |
| 95 | `<field>: is write-once — it was <JSON value> and may not be changed or removed` | 2 | stderr | `set` (joined line, T:1654 → T:1773-1774) | trdd-candidate.ts:258 (protectedFieldViolations, :246) |
| 96 | `refusing <what>: the card is in design/archived/ — archived cards are immutable, definitive history (TRDD-MQE5D28T D8); nothing may change one, not even \`updated:\` or the Approval log` | 2 | stderr | `set` (T:1612), `append` (T:1842), `check-box` (T:1906), `archive` (T:1968); each returns 409 | trdd-candidate.ts:31-34 (archivedWriteRefusal) |
| 97 | `refusing the edit: the card is in design/archived/ — archived cards are immutable, definitive history (TRDD-MQE5D28T D8). The ONE exception IND rule 12 allows is removing (or correcting) a body line that FALSELY and MACHINE-VERIFIABLY contradicts the card's \`column:\` — and this edit does not qualify: <detail>. To be permitted it would have to touch exactly ONE body line carrying a pipeline-state claim whose leading clause names a pipeline position that DIFFERS from \`column: <column>\`, and replace it either with nothing (a removal) or with a claim that AGREES with that column.` | 2 | stderr | `edit` only, printed `BLOCKED trddgrep: <msg>` (cli.ts:975-976) | trdd-candidate.ts:180-190 |
| 98 | `refusing the edit: the card is in design/archived/, with ONE exception: a body line that FALSELY and MACHINE-VERIFIABLY contradicts \`column: <column>\` may be removed or corrected. This edit targets a pipeline-state claim, but it does not qualify: <detail>. The check the tool performs is mechanical: …` (other reasons "agrees" or "unprovable") | 2 | stderr | `edit` only, printed `BLOCKED trddgrep: <msg>` (cli.ts:975-976) | trdd-candidate.ts:197-200 |
| 99 | detail strings for rows 97-98: `the exception covers exactly ONE body line, and this edit touches <n> (<lines>)`; `line <n> is not in the document`; `line <n> is unchanged — this is a no-op, not a correction`; `line <n> carries no pipeline-state claim (<JSON 80 chars>) …`; `the claim "<claim>" AGREES with \`column: <column>\` — it is a redundant second copy, not a false one, and rule 12's exception is for a contradiction`; `the claim "<claim>" cannot be MACHINE-VERIFIABLY proven false against \`column: <column>\` — it names no pipeline position the vocabulary knows, …`; `the replacement is arbitrary prose (<JSON 80 chars>) …`; `the replacement claims "<nextClaim>", which does not AGREE with \`column: <column>\` …` | 2 (via 97-98) | stderr | `edit` only | trdd-candidate.ts:95, 109, 112, 119, 127, 134, 150, 157 |
| 100 | `<id> has open npt/eht children: <ids> — moving it to '<column>' would claim a completion its flock has not reached (a parent cannot reach complete until every child is terminal). Finish or close the children first, or record the successor with superseded-by / supersedes` | 2 | stderr | `move` (T:1969-1970, 409 → 2), `archive` (T:2094-2095) | src/lib/trdd-store.ts:1542 (completionGateRefusal, :1528) |
| 101 | `<id> names npt/eht child(ren) <ids> whose frontmatter does not parse[, and children that resolve to no card: <ids>] — moving it to '<column>' would claim a completion over work that cannot be read. Repair each unparsed child[ and fix each ref to a missing card]`, then one line per unparsed child: `<kid> (<one-line parse error>): <unparsedRepairHint>` | 2 | stderr | `move`, `archive` (as row 100) | src/lib/trdd-store.ts:1557 (head), :1558-1559 (per-child lines). The guard that decides whether the absent-children clause is printed was not read |
| 102 | `refusing to create — title required` (`title required`) | 2 | stderr | `new` | src/lib/trdd-create.ts:212 (thrown; printed via T:1700-1701 as `trddgrep: refusing to create — <message>`) |
| 103 | `title must not contain a colon (grep-first frontmatter rule)` | 2 | stderr | `new` | trdd-create.ts:213 |
| 104 | `title must be one line` | 2 | stderr | `new` | trdd-create.ts:219 |
| 105 | `author must be an identity — <TRDD_IDENTITY_FORMS> (got "<first 40 chars>")` | 2 | stderr | `new` | trdd-create.ts:225 |
| 106 | `<field> entries must be 8-char base36 TRDD ids (got "<first 40 chars>")` (field npt or eht) | 2 | stderr | `new` | trdd-create.ts:229 |
| 107 | `task-type must be one of: <TASK_TYPES joined by ", ">` | 2 | stderr | `new` | trdd-create.ts:232 (the CLI pre-check at T:1643-1644 prints first) |
| 108 | `derivedKind requires parent to be set` | 2 | stderr | internal (derived-card creation; not reachable from trddgrep flags, not traced) | trdd-create.ts:237 |
| 109 | `derivedKind must be "npt" or "eht" (got "<first 40 chars>")` | 2 | stderr | internal, as 108 | trdd-create.ts:239 |
| 110 | `min-approval-requirement must be one of: <AUTHORITY_RANK keys joined by ", ">` | 2 | stderr | `new` | trdd-create.ts:244 |
| 111 | `unknown author authority "<authorAuthority>"` | 2 | stderr | `new` | trdd-create.ts:246 |
| 112 | `invalid starting column "<column>"` | 2 | stderr | `new` | trdd-create.ts:255 |
| 113 | `column "<column>" belongs in zone "<wantZone>", not "<zone>"` | 2 | stderr | `new` | trdd-create.ts:265 |
| 114 | `could not mint a collision-free id in 10 tries — check the RNG` | 2 | stderr | `new` | trdd-create.ts:278 |
| 115 | `author <authorMismatch>` (from mainAgentProjectMismatch, I:34 text) | 2 | stderr | `new` (internal re-check) | trdd-create.ts:340 |
| 116 | `assignee must be an identity — <TRDD_IDENTITY_FORMS> (got "<first 40 chars>")` | 2 | stderr | `new --assignee` | trdd-create.ts:352 |
| 117 | `assignee <assigneeMismatch>` | 2 | stderr | `new --assignee` | trdd-create.ts:356 |
| 118 | `The content of the TRDD/PRRD/SPEC file changed since your command was enqueued. Please reread the file first.` + `\n  file: <path>` + (`\n  line <n> expected to be BLANK` or `\n  line <n> expected to contain: <JSON>`) + `\n  line <n> actually reads:      <<past end of file> or JSON>`. Printed as `STALE trddgrep: <message>` | 2 | stderr | `edit` | src/lib/pillar/edit.ts:160-170 (StaleDocumentError); printed cli.ts:968-969 |
| 119 | `illegal <kind.label> edit — refused before writing:` + `\n  ` + violations joined by `\n  `. Printed as `BLOCKED trddgrep: <message>` | 2 | stderr | `edit` (TRDD kind) | src/lib/pillar/edit-guard.ts:419-421; printed cli.ts:975-976 |
| 120 | `refusing the edit — it would introduce <n> frontmatter violation(s):` + one line `  • <violation>` per violation. Printed as `BLOCKED trddgrep: <message>` | 2 | stderr | `edit` (TRDD kind) | src/lib/pillar/edit-guard.ts:488-491; printed cli.ts:975-976 |
| 121 | `<basename>: <state> — <code>: <detail>; <code>: <detail>` (or `<basename>: <state> — <detail>`, or `<basename>: <state>`) | 0 for ok, 1 for behind, downgrade, foreign-builder, damaged; 2 for busy, unreadable, or unknown (rank map at T:1403) | stdout (colour codes) | `index-verify` | src/scripts/trddgrep.mjs:1404-1408 (describe); exit at T:1538 |
| 122 | `<id> names npt/eht children that resolve to no card: <ids> — moving it to '<column>' would claim a completion over work that cannot be checked. Fix each ref to the card it means, or remove it with its reason recorded on the card, then move it` | 2 | stderr | `move`, `archive` (as row 100) | src/lib/trdd-store.ts:1561-1563 (branch :1561) |
| 123 | `<id> has NO acceptance checklist, so moving it to '<column>' would record a completion that proves nothing: nothing states what the card promised or whether it delivered. Write the checklist first, then move it` | 2 | stderr | `move`, `archive` (as row 100) | src/lib/trdd-store.ts:1567 |
| 124 | `<id> has <open> of <total> acceptance box(es) still unchecked — moving it to '<column>' would be a false completion. Either the work is not done, or an obsolete box must be struck through with its reason (never silently ticked)` | 2 | stderr | `move`, `archive` (as row 100) | src/lib/trdd-store.ts:1570 |
| 125 | `rule <id> (line <n>) already has this text and <meta key>:<source> — nothing was added` (PRRD `add` path) | not reached by trddgrep (trddgrep never calls runPillarCli; grep empty) | not reached | none | src/lib/pillar/cli.ts:801 |
| 126 | `edit #<n>: <flag> contains a line break — \`edit\` changes ONE line and never creates one. To create a rule use \`<tool> add golden\|silver "<text>"\`.` (PRRD only) | not reached (inside `if (kind.name === 'prrd')`, cli.ts:1023) | not reached | none | src/lib/pillar/cli.ts:1028 |
| 127 | `removing rule <id> from a PRRD without <record key> would let its number be reused — run \`prrdgrep init --upgrade\` first. Nothing was changed.` (PRRD only) | not reached (prrdRecordEdits, cli.ts:1190; trddgrep passes its own deriveEdits at T:1582) | not reached | none | src/lib/pillar/cli.ts:1211 |
| 128 | `cannot bump \`updated:\`: the document does not open with a \`---\` fence. Pass --no-bump for a raw edit.` | 2 (via row 4-style wrapper, row 72) | stderr | `edit` (T:1582 deriveEdits) | src/lib/trdd-store.ts:424, 485 |
| 129 | `cannot bump \`updated:\`: the opening \`---\` fence is never closed. Pass --no-bump for a raw edit.` | 2 (via row 72) | stderr | `edit` (T:1582) | src/lib/trdd-store.ts:434, 485 |
| 130 | `cannot bump \`updated:\`: the card has no \`updated:\` field, and inserting one would shift the lines you read. Pass --no-bump, or run \`trddgrep set <id> updated <iso>\` first.` | 2 (via row 72) | stderr | `edit` (T:1582) | src/lib/trdd-store.ts:490-492 |
| 131 | `refusing to rename <id> — the destination <basename> already exists — refusing to overwrite it` | 2 (409 → T:1773-1774) | stderr | `set title` | src/lib/trdd-store.ts:863, 868 (throw), 1727-1729 (catch that wraps it) |
| 132 | `trddgrep: could not run — could not stage the renamed card <basename> — the index would otherwise hold the OLD blob at the NEW path` | 2 (uncaught: rethrown at trdd-store.ts:1780-1789, row 4 at T:80-82) | stderr | `set title` | src/lib/trdd-store.ts:1775-1777 |
| 133 | `3P-KAN-06: cannot move into blocked — \`blocked-by\` is empty and no other park form (a future \`review-after:\`, or a \`hub-blocked\`/\`fleet-ask\` label) is present. Set \`blocked-by\` (or one of those) first, then move.` | 2 (409 → T:1969-1970) | stderr | `move` to `blocked` | src/lib/trdd-store.ts:1406-1412 (status 409 at :1411) |
| 134 | `no section named "## Approval log"; existing sections: <list or (none)>` (SectionNotFoundError) | NOT TRACED: the catch around advanceColumn and promoteTrdd was not read; if none, row 4 (exit 2) | stderr | `move` (approval-log write, appendApprovalLog) | src/lib/trdd-store.ts:586-588 (class), :617 (throw), :532-533 (appendApprovalLog), :1032 and :1480 (callers) |

## Lib text for `res.error` (rows 44, 46, 55, 64)

These strings reach stderr through `trddgrep: ${res.error}`. The exit code is the status rule in each row. Strings copied from the lib:

- `TRDD not found` (status 404): S:664, S:1178, S:1233, S:1320, S:1606, S:1835, S:1899, S:1965
- `Only a proposal can be approved; <id> is in <zone>` (409): S:1183
- `Only a proposal can be refused; <id> is in <zone>` (409): S:1238
- `Only an open (tasks/) TRDD can be advanced, or a proposals/ card re-proposed to column 'proposal'; <id> is in <zone>` (409): S:1336
- `Cannot leave blocked — still open or unresolvable: <ids> (use --clear-blocker to override)` (409): S:1359, S:2014
- `Invalid column "<column>" — not one of the ratified values` (400): S:1374
- `Column "<column>" belongs in design/<zone>/, not <zone>/ — advance does not move folders; use the promote/refuse/archive verb for that transition` (409): S:1380
- `refusing to set \`column:\` directly — a column change is half of a transition … Use \`trddgrep move <id> <column>\`` (409): S:1617
- `field and value must be one line, and a field name carries no colon or whitespace` (400): S:1624
- `refusing the set — it would introduce: <violations joined by "; ">` (409): S:1654
- `refusing to rename <id> — its filename is not a TRDD filename the slug grammar recognises, …` (409): S:1712; `refusing to rename <id> — <basename> already exists in design/<zone>/; nothing was changed` (409): S:1720; `refusing to rename <id> — <err.message>` (409): S:1729
- `the heading and the text must each be one line — a newline here could open a second \`---\` fence …` (400): S:1845
- `no section named "<heading>"; existing sections: <list or (none)> — pass --create to add it` (400): S:1853
- `refusing to create "## <heading>" on a definitive card (column: <column> in design/<zone>/) — only "## Approval log" may be created here` (409): S:1868
- `no acceptance box <n> — the card has <m> (fenced code is not counted, matching the terminal gate)` (404): S:1916
- `box <n> is already \`[<mark>]\` — refusing a write that changes nothing, …` (409): S:1919
- `<id> is already archived — <archivedWriteRefusal text>. To record that a newer card replaces it, set \`supersedes: [<id>]\` on the replacement` (409): S:1980
- `Cannot leave blocked …` and `completionRefusal` / `archived` / `guard.error` values (409 or 400): S:682, S:1392, S:1612, S:1842, S:1906, S:1968, S:2038 (the inner texts were not read)

## Common shapes

- Prefix: every refusal is `trddgrep: ` (or `trddgrep: could not run — ` for a could-not-run). The exceptions are `STALE trddgrep:` and `BLOCKED trddgrep:` (row 70-71, from C) and the bare `<basename>: ` prefix of the index-verify messages (rows 31-33), which name the index file instead.
- Separator: a dash `—` (em dash, U+2014) joins the verb or the cause to the detail. Some lines use a colon instead (`trddgrep: no TRDD <id> under <dir>`, row 49).
- Shape: one line on stderr in almost every case. Multi-line exceptions: row 41 (header line, then one `  • <violation>` line per violation), row 19 (message plus a newline and the repair hint), row 12 (one long line, not wrapped in source by a list), and row 37 (one string built from concatenation, one line on output).
- Stdout refusals: rows 20, 21, 22, 66 print to stdout with colour codes (`C.r`) and a leading `\n`. Their exit codes are 1 and not 2, so a caller that reads stdout must also read the code.
- Exit code: 2 for usage and could-not-run; 1 for not found (404 or the explicit "no TRDD" lines); 3 for partial answers with omitted unparseable cards; 141 for EPIPE (silent). Row 15 is the one exit 2 with no text.

## How the sites were found (and what is not verified)

1. Searched trddgrep.mjs (T) for `process.exit|exitCode|console.error|stderr.write`: 168 grep hits, including comment lines. `grep -c 'process.exit('` gives 85 exit calls. Also searched `console.log(C.r` and `no TRDD` for the stdout forms (rows 20-22, 66).
2. Searched `src/lib` and `src/scripts` with the same pattern: hits in src/lib/pillar/cli.ts (37), src/lib/pillar/stdio.ts (9), src/lib/pillar/sqlite-loader.ts (1, a comment). T imports stdio.ts (T:51) and cli.ts (T:1557, `edit` only). From cli.ts only `runPillarEdit` (C:993-1122), its UsageError sites and the catch (C:958-980) are reached by trddgrep; `die` and `dieRefused` (C:371-384) are not reached. trddgrep never calls `runPillarCli` (grep empty).
3. Call sites read: all 85 `process.exit(` calls, each in its own context chunk, in two passes. Read in the second pass: T:1138 (exitUnparsed in the failsafe read), T:1177 (same stdout line as T:1086, inside case `show`), T:2384 (end-of-file exitPartial). Stdout refusal lines read: rows 20-22 and 66. The 168 grep hits are not the count of sites read.
4. Lib messages read (line ranges): trdd-candidate.ts:31-34, :95-157, :180-200, :232-391; trdd-store.ts:424-434, :485-492, :532-533, :586-617, :863-868, :1032, :1406-1412, :1480, :1528-1571, :1700-1795; trdd-create.ts:212-356; trdd-identity.ts:20-60; trdd-vocabulary.ts:718-724, :757-759; edit.ts:160-170; edit-guard.ts:419-421, :488-491; cli.ts:800-801, :1023-1030, :1190-1213; T:1403-1408 (index-verify rank and describe).
5. Lib sweep, saved at reports_dev/fast-worker/jwjnkl5s-lib-sweep-2.txt and read whole: every module trddgrep.mjs imports (list at reports_dev/fast-worker/jwjnkl5s-imports.txt), grepped for `res.error`, `return {`, `throw`, `ok: false` and refusal-like template literals. Reached by trddgrep and tabulated: trdd-store, trdd-candidate, trdd-create, trdd-identity, trdd-vocabulary, pillar/cli.ts, pillar/stdio.ts, edit-guard, edit.ts. Not reached or not tabulated, see section 5. The lib text table above holds 18 bullet lines, each covering 1-8 strings.
6. Not traced: row 134's exit (the catch, if any, around advanceColumn and promoteTrdd was not read).

## 5. Gaps still open (box 1 is unticked for these)

- parseEditFlags UsageError texts (cli.ts:118-271) reached through `trddgrep edit` (T:1557, T:1575): read the line numbers only, not each message or its exit.
- index-db.ts, index-decision.ts, index-build.ts, index-open.ts, registry.ts, state-dir.ts, design-root.ts, gray-matter-nocache.ts: messages reached by the index and walk paths (index warnings, `could not answer`, registry warnings, frontmatter fence and mapping errors). Only the rows that name the verb and status are tabulated (rows 28-33, 121, 1-2 of the stdout set); the rest are not tabulated.
- trdd-doctor.ts messages: these are lint findings printed by `validate`, `lint` and `doctor` as data lines, not refusals; not tabulated.
- trdd-edit-guard.ts messages: not reached by trddgrep (editTrdd is not called from trddgrep.mjs; grep empty).
- Row 134: exit not traced (see section 4 item 6).
