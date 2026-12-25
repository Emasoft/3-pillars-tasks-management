---
trdd-id: 7UVVT1Q8
title: Contract and frontmatter-parse hardening after review
column: complete
status: archived
created: 2026-11-04T11:42:23+0100
updated: 2026-12-25T19:11:06+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T11:42:23+0100
parent-trdd: 53GAE0MO
implementation-commits: [cec3340, 46e7ace, ce8011b, adc0da0]
---

# Contract and frontmatter-parse hardening after review

- [x] 1. Structural test: no file under src/ except src/lib/gray-matter-nocache.ts imports or requires the gray-matter package
- [x] 2. Pin gray-matter to exactly 4.0.3 in package.json and package-lock.json, npm ci still valid
- [x] 3. parseFrontmatter strips control characters from the language echoed in the refusal message
- [x] 4. Tests: set and prrdgrep show refuse non-YAML frontmatter fences and run nothing
- [x] 5. show --json frontmatter carries every top-level value as written, never YAML-typed
- [x] 6. show --json npt and eht keep non-local refs as written, like blocked-by
- [x] 7. Help text states that --version must be the only argument

## Approval log

- 2026-11-04T11:42:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-04T12:23:37+0100 — column → dev. revision round R1-R6 in progress
- 2026-11-04T16:02:27+0100 — column → human_review. boxes met; S9 and S15 corrections carried by the next commit message
- 2026-12-25T19:11:06+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code.

## Revision round

- [x] R1. frontmatterAsWritten replaced by a js-yaml safeLoad FAILSAFE_SCHEMA parse in src/lib/gray-matter-nocache.ts, js-yaml pinned 3.15.2 devDependency, raw block refused on a language fence, null forms pinned
- [x] R2. janitor-contracts tests restore ticket-evidence deepEqual and cover block scalar, nested map, trailing comment, quoted key, indented comment, CRLF, three null forms, malformed local npt/eht ref
- [x] R3. single-import test widened to js-yaml, any quoted literal outside gray-matter-nocache.ts fails, comment calls it a tripwire
- [x] R4. refusal strips Cc and Cf characters from the echoed fence language and file path, U+202E tested
- [x] R5. prrdgrep show and specgrep show refuse a language-fenced file with non-zero exit, stderr naming the file, empty stdout, tested
- [x] R6. frozen-contract wording updated to the R1 shape in the show --json comment, trddgrep help, and TRDD-E5TV4T47

## Revision round 2 (queued after review of 46e7ace)

- [x] S1 One rule for a language-fenced file across the three tools: measure what trddgrep board/search do with one fenced card (exit code, stdout, stderr), then make prrdgrep/specgrep list and search do the same per file (name the refused file on stderr, keep serving the rest) instead of refusing the whole answer; test it.
- [x] S2 Guard every pillar WRITE verb, not only edit: prrdgrep add (and any promote/demote or specgrep write verb) refuses a language-fenced document, exit 2, bytes unchanged; test each.
- [x] S3 Pin the gray-matter cache bypass: a test asserts matter.cache stays empty after parseFrontmatter and parseFrontmatterUntyped; update the header comment that says no test pins it.
- [x] S4 Move the doc comment "id-exact beats id-prefix beats text" back above function search in src/lib/pillar/cli.ts.
- [x] S5 Correct the parseFrontmatterUntyped comment "only the typing differs": FAILSAFE rejects explicit tags (!!int, !!timestamp, !!binary) the typed schema accepts and keeps << as a literal key; grep the three corpora for !! and << in frontmatter and report.
- [x] S6 Replace the inline well-formed-id regex in src/scripts/trddgrep.mjs show --json with the existing id validator if one exists; note on E5TV4T47 that blocked-by now also keeps a malformed local ref as written.
- [x] S7 Note on card E5TV4T47: show --json frontmatter comes from a re-read, so a concurrent edit can make it disagree with column, title and the ref arrays (accepted).
- [x] S8 If card DZRRWNRH follow-up finds prrdgrep lets a golden change through without --user, fix it in src under the security card it mints.
- [x] S9 Next commit message corrects 46e7ace: js-yaml was NOT previously imported by any src module (only by gray-matter internally); the malformed-ref change also affects blocked-by; list and search refused the whole answer.
- [x] S10 The typed parse refuses a frontmatter whose top level is not a mapping (scalar or list), like the untyped one; test both.
- [x] S11 One comment line at the @ts-expect-error js-yaml import notes that an arriving @types/js-yaml makes the directive unused and moves the typecheck baseline.
- Amendment S1 (orchestrator, 2026-11-04): measure trddgrep board, search and --porcelain on a corpus with one language-fenced card (exit code, stdout, stderr); make prrdgrep/specgrep list and search serve every readable record, name each refused file on stderr, and exit 2 whenever ANY file was refused (a partial answer never exits 0). Do NOT change trddgrep exit code or --porcelain output (frozen janitor contract): report the measurement, the orchestrator decides.
- Amendment S5: the three corpora are this repo design/, the ai-maestro repo design/ (read-only) and the ai-maestro-janitor design/ (read-only).
- Amendment S8: card DZRRWNRH golden-guard test found no gap, so S8 is ticked as not needed.
- Amendment S9: the commit message is the orchestrator duty; S9 stays unticked until that commit.

## Revision round 3 (after review of ce8011b)

- [x] S12a Measure before changing trddgrep: trddgrep lint parse findings (count and file list) on this repo design/, ~/ai-maestro/design and the ai-maestro-janitor design/ (read-only, --design-dir), with the current dist after S10; report every unparseable card found.
- [x] S12 trddgrep: when any card frontmatter does not parse (any parse error), board, search, next, --porcelain (bare and with a pattern) and show OMIT that card row from stdout, print one stderr line per broken card naming its file and the error, and exit 3; every other row is printed as before. lint/validate keep their own grammar. Test each verb.
- [x] S14 Exit 3 means partial answer (stdout holds every readable record, each refused file is named on stderr). prrdgrep/specgrep list and search move from exit 2 to exit 3 for that case (2 stays could-not-run, 1 none; nothing readable because every document was refused is 3 with empty stdout). Update the exit-code lines in the help of all three tools and the tests.
- [x] S13 fenceGated (src/lib/pillar/cli.ts) also reads the document own first line from disk inside the lock, independent of the aligned prevLines/nextLines; test prrdgrep add on a fenced PRRD that has no tier heading (the index-0 path), refused, bytes unchanged.
- [x] S16 help of prrdgrep/specgrep says a language-fenced file can only be fixed by hand (the tools refuse to edit it).
- [x] S15 (orchestrator, leave unticked) next commit message corrects ce8011b: S6 validator change, if not in src/scripts/trddgrep.mjs, is named as not made; S10 changed trddgrep too (a scalar or list top level is now a parse error).

## Provenance

- S9 and S15 corrections are carried by commit 767153b's message (not by 46e7ace or ce8011b)

## Evidence

- 2026-12-25: all boxes were met before; the checks named in them stand in src/lib/gray-matter-nocache.ts and tests/frontmatter-no-exec.test.mjs, which passes. The review that it waited for was made by the main agent, as the USER allowed on 2026-12-25.
