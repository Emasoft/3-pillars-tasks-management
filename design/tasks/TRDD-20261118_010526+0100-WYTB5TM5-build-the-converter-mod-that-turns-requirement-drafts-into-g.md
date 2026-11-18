---
trdd-id: WYTB5TM5
title: Build the converter mod that turns requirement drafts into golden PRRD rules
column: blocked
status: tasked
created: 2026-11-18T01:05:26+0100
updated: 2026-11-18T01:14:12+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:05:26+0100
parent-trdd: N1WOZXB3
blocked-by: [4JWNJQEE]
blocker-probe: sh -c 'root=$(git rev-parse --show-toplevel 2>/dev/null); f=$(find "$root/design" -type f -name "*-4JWNJQEE-*.md" 2>/dev/null | head -1); if [ -z "$f" ]; then echo PROBE-UNAVAILABLE; else grep -m1 "^column:" "$f"; fi'
blocker-holds-if: not-match:^column:\s*(complete|completed|published|live|superseded)$
pre-block-column: design
derived: true
derived-kind: npt
---

# Build the converter mod that turns requirement drafts into golden PRRD rules

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 4 of its plan). It has no derived cards of its own. Its stages (a) to (e) are one card today; if a stage needs its own card, that card is a sibling under TRDD-N1WOZXB3, never a child of this one.

Nothing is built yet. BLOCKED on step 3 (the metadata block of a rule, TRDD-4JWNJQEE). Decision 3 was answered by the USER on 2026-11-18 (quoted whole in the STATE block of TRDD-N1WOZXB3): the authority to add golden rules from a saved draft is given, and a draft becomes golden rules only after the process of integration, update and deduplication that uses the llm-ext classifier commands. The USER will send the instructions written for the design of those llm-ext commands ("i made them exactly for this"); open design point 2 below waits for them.

## Task

Build the converter as a mod of this plugin: it turns a saved requirement draft into concise golden rules of the project PRRD, one line per rule, numbered and dated, through a process of integration, update and deduplication that uses the Jev classifier through the llm-ext CLI.

The USER's orders for this process are quoted whole in TRDD-N1WOZXB3 (the sixth order of 2026-11-18, the seven messages and the six drafts of 2026-11-03). They are the specification; the arrangement below is the reading of the session that wrote this card.

## Process

(a) Secrets are redacted first.
(b) A background Haiku subagent breaks the marked prompt into short candidate rules. It finds the rule inside unrelated text, splits "and.. and.. and also.." sequences, reports when there is no rule, corrects typos and grammar, and phrases each candidate as a requirement rule or a properties/attributes/measures definition. It receives the 2 or 3 previously marked prompts, in conversation order, as context. A candidate is short enough for Jev.
(c) Jev run 1, the duplicate check: one request per existing rule, holding only the candidate and that rule.
(d) Jev run 2, the version check: a different request, prompt and Jev mode from run 1.
(e) Outcome. A duplicate writes nothing. An earlier version is merged by Haiku, keeping the form of the existing rule where possible, and the rule is updated. Neither: the candidate is added unchanged as a new rule with a new number.

## Open design points

1. Can a mod run the llm-ext CLI and start a background Haiku subagent, and how. The USER's rule prefers native mod libraries to external scripts.
2. Which llm-ext commands serve (b), (c) and (d). The llm-externalizer repository documents a requirements pipeline in `skills/llm-externalizer-cli-reference/references/requirements-pipeline.md` and `classify.md`. Neither file was read by the session that wrote this card; what follows is by a research report of 2026-11-18 and must be checked against the two files. `classify requirements` finds the requirement sentences. The reference's own recipe for duplicate, updated version or new is one `classify label` run with three classes, which conflicts with the USER's order of two different requests and modes. `classify find` in json mode takes 2 to 250 candidates per call, which conflicts with the USER's order of one candidate and one existing rule per request; TRDD-N1WOZXB3 names it as an example for run 1, and that example is unresolved. Whether `llm sem-deduplicate` fits was not tested.
3. Prerequisite: the user messages of session 09828771 of the mods-expert-developer project are read without a keyword filter for further orders (12 matched messages were not read).

## Constraints

- A rule added by the converter names its source draft, so the USER can trace and correct a wrong extraction. A golden rule cannot be removed by an agent.
- The text of the drafts (redacted for secret shapes only) and each compared rule are sent to an outside model. A project that forbids outside model services cannot use the conversion; the mod says so and still saves the draft.
- Without the llm-ext CLI the draft is saved and the conversion stops with a clear message. One instance of the local decision server runs on the authoring machine; the mod never starts one.
- Every function has an on/off switch, and the debug log is redacted of secrets. No MCP server.

## Acceptance

- [x] Decision 3 is recorded in TRDD-N1WOZXB3 in the USER's words.
- [ ] The open design points are answered in this card, each llm-ext command checked against its documentation.
- [ ] The USER's three example cases (duplicate, previous version, no result) give the outcomes the USER wrote.
- [ ] A prompt with no rule adds nothing; a prompt with several rules adds each one as its own rule.
- [ ] Run 1 and run 2 are different requests, each holding one candidate and one existing rule.
- [ ] Each added or updated rule carries its dates and its source draft.
- [ ] The tests pass, run as single files; type-check and lint report no new finding.

## Approval log

- 2026-11-18T01:05:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T01:05:30+0100 — column → blocked. waits for step 3 (TRDD-4JWNJQEE) and the USER's decision 3 of TRDD-N1WOZXB3
