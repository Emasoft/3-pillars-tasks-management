---
trdd-id: DO90L9NE
title: Choose the YAML parser by differential against js-yaml
column: todo
status: tasked
created: 2026-11-09T23:15:05+0100
updated: 2026-11-09T23:17:02+0100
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
