---
trdd-id: EG2D8LRO
title: mod tests that do almost no work time out on a loaded machine and stop a release
column: complete
status: archived
created: 2026-12-23T22:07:58+0100
updated: 2026-12-23T22:20:36+0100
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
approval-datetime: 2026-12-23T22:07:58+0100
parent-trdd: KBT7IQCT
derived: true
derived-kind: eht
implementation-commits: [a623d27d]
---

# mod tests that do almost no work time out on a loaded machine and stop a release

## Problem

The kit for mod tests stops a test after 5 s. On 2026-12-23 the publish of 0.3.0 stopped at its test stage, at a load average near 500, with nothing pushed or tagged: 3 of 675 mod tests failed. Two were stopped by that watch (5211 and 5163 ms). The third is the one test that judges speed: 5281 ms, over its limit of 5000 ms. Because that one was not a timeout, scripts/test-hooks.mjs did not run the files a second time.

## Decision

- The 5 s are a watch against a test that hangs, not a check: these tests check what the mod did, on a clock of their own. For every test that starts a session the watch goes to 60 s, from one constant in hooks/tests/slow.ts. A test that hangs still fails.
- The speed test (design-guard-logic, a text of any shape is read quickly) keeps its limit of 5000 ms. Load can only add time, so it takes the fastest of at most six rounds.
- The suite as a whole also ran past the 1800 s that scripts/publish.py allows it. The setting made for that, PLUGIN_TEST_SUITE_TIMEOUT, is used for the release; no test is skipped.

## Acceptance

- [x] every mod test that starts a session has the longer watch, and no expected value was changed
- [x] the full run of the mod tests passes at a load average above 100
- [x] the two faults of the publish pipeline found with it are reported to Emasoft/claude-plugins-validation

## Evidence

- 2026-12-23: reported as Emasoft/claude-plugins-validation issue 393: the fork probe of publish.py is triggered by its own source, so a publish runs the suite four times; and the limit of the push (6000 s) ignores PLUGIN_TEST_SUITE_TIMEOUT.
- 2026-12-23: npm run test:hooks on a623d27d, load average 235 at the start and 214 at the end: 675 pass, 0 fail, 477 s, no second run needed. Every test with the watch of 60 s took less than 14 s; the slower ones judge speed or a 4 MiB text and have their own limits of 140 and 180 s.

## Approval log

- 2026-12-23T22:07:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T22:20:36+0100 — COMPLETE by main-agent@3-pillars-tasks-management. 675 of 675 mod tests pass at a load of 213 to 235; both pipeline faults are reported.
