---
trdd-id: DO90L9NE
title: Choose the YAML parser by differential against js-yaml
column: dev
status: tasked
created: 2026-11-09T23:15:05+0100
updated: 2026-11-18T20:27:49+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:05+0100
npt: [8ZVBIW66, 03LAU6AB]
eht: [OUUP1GD8]
labels: [kanbangrep, kgrep-e1]
---

# Choose the YAML parser by differential against js-yaml

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K01.
Template: T-SPIKE (plan rev 3, section 8)
Order (plan section 10): after K94.
## Done when
- [ ] rule C6 is applied and the winner is recorded
## Steps
- (1) The oracle prints, for each fixture file, `{data, error}` as JSON through gray-matter and js-yaml from R/node_modules.
  Gate: it runs over the 4710 real frontmatters and writes nothing (mtimes compared).
- (2) Probe crates for saphyr-parser, yaml-rust2 and the subset parser. Each prints the same JSON, with our resolvers and duplicate-key check.
  Gate: each builds.
- (3) Diff the real set.
  Gate: a divergence count per candidate.
- (4) Generate 2000 mutations: tabs, duplicate keys including `1` against `"1"`, ` #`, CR-only, NUL, nesting 70, a missing close, BOM plus CRLF.
  Gate: the counts per category are recorded.
- (5) Apply the rule.
  Gate: the decision line is on the card.

## Approval log

- 2026-11-09T23:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T19:47:51+0100 — column → dev by main-agent@3-pillars-tasks-management. stage 1 dispatched to a worker on 2026-11-18

## Mode 4 of the oracle (2026-11-18)

The oracle of TRDD-8ZVBIW66 (K94, commit a7c5ef9, `scripts/kanbangrep-oracle.mjs frontmatter <file>...`) departs from the wording of K01 step 1 in the plan ("through gray-matter and js-yaml from node_modules"): its `{data, error}` comes from trddgrep's `parseFrontmatter` (`src/lib/gray-matter-nocache.ts`, re-exported by `dist/card-graph.mjs`), which is gray-matter 4.0.3 with js-yaml 3.15.2 plus the refusal of a language fence (`---yaml`, `---js`), throwing overrides for the javascript and coffee engines, and the refusal of a non-mapping top level. Decided by the main session: the Rust parser must accept and refuse what trddgrep does, so this is the reference; a parser that matches bare js-yaml but not these three checks fails the differential on the fence and mapping fixtures, and that is the wanted result. Error messages carry the file path as trddgrep's do (` — <file>` suffix).
The versions above were read by the main session in `node_modules/gray-matter/package.json` and `node_modules/js-yaml/package.json`. The oracle was checked after its final build (main session, same day; TRDD-8ZVBIW66 is archived and cannot take it): on the committed bundles of a7c5ef9 and the copy `reports_dev/sonnet-worker/k94/design-copy`, `oracle next` and `trddgrep next --no-index --limit 0` give the same 329 rows in the same order, compared on id, column, unblocks and priority (titles not compared; 0 different; `reports_dev/sonnet-worker/k94b/next-oracle-final.txt`, `next-cli-final.txt`), and the oracle's `unparsedOpen` names the same six cards trddgrep omits on stderr.
The fixture set of TRDD-03LAU6AB is ready (gitignored, private, never sent outside): `tests_dev/kanbangrep/real-frontmatter/`, 5677 card files from 62 corpora found by the plan's discovery (section E4), each with its oracle mode 4 answer in `expected.jsonl` (5676 data lines, 28 of them an empty object, and 1 error line). The plan's "4710 real frontmatters" is its 2026-11-05 count; on 2026-11-18 the same discovery gives 5648 frontmatters (5676 data minus 28 empty) plus the 1 parse error, so step (1)'s gate reads "all frontmatters of the fixture set", not the number 4710. The 28 empty and the 1 error match plan A8 exactly; 910 cards were created after 2026-11-05, which covers most of the growth.

## Comparison contract and protocol (2026-11-18)

Set by the main session before any probe exists: every probe gets the whole card file; one shared crate does all of gray-matter's and trddgrep's wrapper work (BOM, CRLF, delimiter split, empty frontmatter, fence and engine refusals, non-mapping refusal) and the scalar resolvers, byte-identical for all three candidates, so only the YAML parser differs. A line diverges when one side errs and the other has data, or both have data and the JSON values differ; error messages are never compared; key order is not a divergence (counted apart as information). Scalar rules come from reading js-yaml 3.15.2 and gray-matter 4.0.3 in node_modules, recorded with file:line in the probe workspace's CONTRACT.md. One candidate (saphyr-parser) is built first with the shared crate and the comparator; the comparator is proved (oracle against itself 0, one altered value at least 1) before use; the other two candidates start only after that. Each candidate's first-run count is recorded before any fix; later fixes are labelled rounds. Mutations: a fixed seed, expected answers only from oracle mode 4 on the mutated files; "a missing close" means two named categories, a missing closing `---` delimiter and an unclosed flow bracket. Probe sources are gitignored (`scripts_dev/k01-yaml/`), so their sha256, the Cargo.lock hash and the exact commands go on this card. Only counts go on cards and commits, never card text.
Additions, same day: (1) the shared crate's interface to a parser is the parser's event stream (mapping, sequence, scalar with style, tag and anchor, alias); the shared crate builds the tree, resolves plain scalars and runs js-yaml's duplicate-key check, so a candidate's own loader is never used; a candidate with no event stream would hide duplicate keys from the shared check, which disqualifies it from this design unless it is adapted and the loss written down. (2) The gate for the other two candidates is the proof of the shared layer and the comparator, not saphyr's count: a saphyr divergence is a result, never tuned away in its adapter. (3) Why key order is not a divergence: kanbangrep's outputs are fixed key sets frozen by K08 (shard, manifest, snapshot, ndjson, porcelain) and named display fields (K27); no planned verb echoes a frontmatter map in source order. Key-order differences are still counted, so a later verb that echoes one can re-open this. (4) The probes fetch the crates.io index and their crates; the Cargo.lock sha256 goes here with the result.

## Stage 1 result (2026-11-18)

Worker report `reports_dev/sonnet-worker/20261118_200356+0100-DO90L9NE-stage1.md`, read whole by the main session. Workspace `scripts_dev/k01-yaml/` (gitignored). The shared crate `fm` (std only) takes parser events (document, mapping, sequence, scalar with style, tag and anchor, alias) and does rules R1-R20 of its CONTRACT.md, each with a js-yaml or gray-matter file:line; the saphyr adapter maps events one to one and never uses saphyr's loader. The oracle's JSON writes a Date as `{"$date": iso}`, a non-finite number as `{"$num": ...}` and binary as `{"$bin": hex}`, not an ISO string and null as this card's step (1) and the brief said; the probes follow the oracle. The oracle's output has its keys sorted, so key order cannot be measured from it at all. Comparator proved: expected against itself 0, one changed value 1. saphyr-parser =0.3.3 (0.3.4 exists, not measured): the first run on the 5677 fixtures, made after one fix of the probe's output format (a missing closing brace, seen on the smoke set before any fixture run, by the worker's account), gave 0 divergent (5676 data equal, the 1 error both sides), 0 panics, no parse-fix round; the fixtures were re-hashed against the manifest before and after, 0 mismatches. Weak evidence: by rough text counts the fixtures hold no tab in a frontmatter, no BOM, no merge key, no `!!` tag (1 file holds a `!` token, not checked), 2 CRLF files, 2 anchor-like texts. On 80 hand-made smoke cases, 4 diverge, none tuned: tab after `:` and tab indentation (saphyr errors, js-yaml accepts); `&k key: 1` with `*k` (js-yaml errors, saphyr binds the anchor to the key); a raw control character inside a quoted scalar (a gap of `fm`, not of the parser: TRDD-QPCDG9CU). Dependencies: arraydeque, thiserror (+impl), proc-macro2, quote, syn, unicode-ident; 3 build scripts (thiserror, proc-macro2, quote); no network crate. Fetched from crates.io: the index and saphyr-parser 0.3.3 (`cargo info yaml-rust2` also downloaded yaml-rust2 0.13.0). Cargo.lock sha256 06437eb1ec89fc70ab669f3ab6cb33071ae9811a3d3fa797213eaafd81cd8af8; the sha256 of every source file and the exact commands are in the report. Only saphyr is measured so far; yaml-rust2 and the subset parser run in stage 2, and the mutation set is the expected decider if they also read 0 on the real set, as plan A7 suggests.

## Mutation set (2026-11-18)

Worker report `reports_dev/sonnet-worker/20261118_201921+0100-DO90L9NE-mutations.md`, read whole by the main session. 2000 synthetic card files (never derived from the private fixtures) in `scripts_dev/k01-yaml/mutations/` (gitignored), seed 20261118, a per-file PRNG; two runs with the same seed are byte-identical (`diff -r` 0). Categories of 155 files each, with oracle mode 4 answers (data / error): tab after `:` 155/0; tab indentation 65/90; duplicate plain keys 0/155; `1` against `"1"` and other resolver pairs 4/151; ` #` in a value 140/15; CR-only line ends 97/58; NUL 38/117; depth 70 flow 129/26; depth 70 block 155/0; missing closing `---` 94/61; unclosed flow bracket 0/155; BOM plus CRLF 155/0; and 140 unmutated control files 140/0. Total 1172 data, 828 error. "Depth 70" means 70 nested collections below one key (checked in the files as at least 70, exactness by the generator code). The CR-only variants were changed once after the first run's oracle answers showed 4 of 5 ending in the fence refusal before any parser ran (that run kept in `superseded-run1/`, unused), so CR-only coverage now reaches the parser; CR-only-without-a-final-break was dropped. Some cases (CR-only `all`, NUL after the opener) stop at the shared layer's fence refusal, so they test `fm`, not the candidates; they count the same for all three. Byte checks per variant confirm each category's mutation is present. sha256: gen.mjs 25283fa717ecec94dbfa33a6ef952d10981ff1a2ec4db0faeb1340e92af9536c, manifest.jsonl 5b5b169e088b102b3272bb70c9790d79cad9a81dc4284cdfd7affc45978e4dce, expected.jsonl af4d21de90e195b618ca513bc1126543a900c796dd863e58d3c10b082fcaf5ed.

## Stage 2 result (2026-11-18)

Worker report `reports_dev/sonnet-worker/20261118_202314+0100-DO90L9NE-stage2.md`, read whole by the main session. The shared crate `fm` stayed byte-identical (its 7 files hashed before and after); the fixtures were re-hashed before and after, 0 mismatches. On the 5677 real files, the 80 stage 1 smoke cases and 70 more hand-made cases of the worker's own: saphyr-parser =0.3.3 0 / 4 / 5 divergent; yaml-rust2 =0.13.0 (default features off; event API `Parser` with an `EventReceiver`, loader unused; 0 crate downloads, its 4 dependencies came from the local cache; no build script and no network crate by grep) first run 0 / 4 / 6, its 4 smoke cases the same as saphyr's; the hand subset parser (std only, its subset and refusal codes written into CONTRACT.md before its first run) first run 11 / 22 / 24. All 11 subset divergences on the real files are one construct: a one-pair mapping inside a flow sequence (`[a: b]`), which plan A7 does not list (own TRDD). A labelled round r1 added that construct after the 11 failures were seen: 0 / 22 / 15, a fit to the real set, not evidence the subset is complete. Every divergence of every probe is "js-yaml has data, the probe refuses", except the quoted control character (TRDD-QPCDG9CU). js-yaml accepts and both libraries refuse `[,]`, `[a,,b]`, `"x"#c`, a lone-surrogate escape and a flow continuation line at indent 0; yaml-rust2 alone refuses `[x: [1, 2]]`; both libraries accept an anchor on a first block key that js-yaml refuses. Under rule C6 the subset parser's first run fails the real-set gate (11, not 0); saphyr and yaml-rust2 pass it, so the mutation set decides between them. The worker disclosed a heredoc file write, `head`/`sed -n`/`cut` on its own outputs and crate sources (never on the fixtures) and three `cd /tmp` with no write there.
