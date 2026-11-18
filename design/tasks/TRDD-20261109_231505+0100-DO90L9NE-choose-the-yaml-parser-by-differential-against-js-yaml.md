---
trdd-id: DO90L9NE
title: Choose the YAML parser by differential against js-yaml
column: todo
status: tasked
created: 2026-11-09T23:15:05+0100
updated: 2026-11-18T19:09:36+0100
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

## Mode 4 of the oracle (2026-11-18)

The oracle of TRDD-8ZVBIW66 (K94, commit a7c5ef9, `scripts/kanbangrep-oracle.mjs frontmatter <file>...`) departs from the wording of K01 step 1 in the plan ("through gray-matter and js-yaml from node_modules"): its `{data, error}` comes from trddgrep's `parseFrontmatter` (`src/lib/gray-matter-nocache.ts`, re-exported by `dist/card-graph.mjs`), which is gray-matter 4.0.3 with js-yaml 3.15.2 plus the refusal of a language fence (`---yaml`, `---js`), throwing overrides for the javascript and coffee engines, and the refusal of a non-mapping top level. Decided by the main session: the Rust parser must accept and refuse what trddgrep does, so this is the reference; a parser that matches bare js-yaml but not these three checks fails the differential on the fence and mapping fixtures, and that is the wanted result. Error messages carry the file path as trddgrep's do (` — <file>` suffix).
The versions above were read by the main session in `node_modules/gray-matter/package.json` and `node_modules/js-yaml/package.json`. The oracle was checked after its final build (main session, same day; TRDD-8ZVBIW66 is archived and cannot take it): on the committed bundles of a7c5ef9 and the copy `reports_dev/sonnet-worker/k94/design-copy`, `oracle next` and `trddgrep next --no-index --limit 0` give the same 329 rows in the same order, compared on id, column, unblocks and priority (titles not compared; 0 different; `reports_dev/sonnet-worker/k94b/next-oracle-final.txt`, `next-cli-final.txt`), and the oracle's `unparsedOpen` names the same six cards trddgrep omits on stderr.
