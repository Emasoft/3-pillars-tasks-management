---
trdd-id: WYTB5TM5
title: Build the converter mod that turns requirement drafts into golden PRRD rules
column: blocked
status: tasked
created: 2026-11-18T01:05:26+0100
updated: 2026-11-18T01:52:05+0100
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

Nothing is built yet. BLOCKED on step 3 (the metadata block of a rule, TRDD-4JWNJQEE). Decision 3 was answered by the USER on 2026-11-18 (quoted whole in the STATE block of TRDD-N1WOZXB3): the authority to add golden rules from a saved draft is given, and a draft becomes golden rules only after the process of integration, update and deduplication that uses the llm-ext classifier commands. The USER pointed to those instructions on 2026-11-18: four TRDD cards of the llm-externalizer project, recorded at the end of this card in the section "The USER's llm-ext command design (2026-11-18)". Open design point 2 can now be answered. NEXT ACTION while this card waits for step 3: read requirements-pipeline.md and classify.md in the llm-externalizer repository, run each named command once on the installed llm-ext with the USER's loading-screen example, and answer design point 2 in this card.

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

## The USER's llm-ext command design (2026-11-18)

* USER message of 2026-11-18, verbatim: "ah, i found them.. they were into TRDD cards of the llm-externalizer project. search for them:", followed by a pasted list of four cards with their column, folder and title: LFTQCFUX, todo, tasks, "classify preset that says duplicate, updated version or new for a rule against existing rules"; Q2VTMG4P, complete, archived, "Skills explain Jev requirement extraction, duplicate check, dedup and update detection"; EB1XGLMJ, human_review, tasks, "Session goal 2026-11-14 local fallback system working, published and installed"; PN7F00RF, backburner, tasks, "Extract candidate rules from PRRD.md and TRDD files for the duplicate and update check".
* The four cards were read whole by this session on 2026-11-18 in the local checkout of the llm-externalizer repository (branch release/13.6.1, design/tasks/). In that checkout TRDD-Q2VTMG4P is in column dev, not complete as in the pasted list. A guess, not checked: the list comes from the published line of that repository (TRDD-EB1XGLMJ says that release/13.6.1 is a rewritten line that was never pushed).
* The directive those cards record is the USER's /goal of 2026-11-04, quoted in TRDD-Q2VTMG4P of that repository under "USER directive verbatim". It is copied here from lines 25 to 47 of that card, line by line, each line prefixed with "> ", blank lines left out. Whether every byte survived the copy, trailing spaces among them, was not checked; TRDD-Q2VTMG4P stays the authoritative copy:
> "complete the TRDDs. make sure the jev functionalities are correctly explained in skills. for example jev should be able to pick explicit rules or requirements among multiple phrases and propositions in a prompt. it should also consider the context from previous messages to decide what is the actual requirement. it should also be able to compare one phrase to a list of requirements and determine if the requirement already exists even with different wording, to avoid duplicates. it should also let deduplicate any list of rules or requirements even if the rules are slightly different in wording. finally it should assess the similarity of a phrase or rule/requirement to existing rules/requirements from a file (i.e. prrd.m, trdds files, et.) to determine if the new rule is an updated version of one of the existing rules.
> EXAMPLE:
> #AUTOMATIC DETECTION AND EXTRACTION OF REQUIREMENT STATEMENTS OR UPDATES FROM THE USER PROMPT VIA A COMBINATION OF JEV AND OF A FREE LLM MODEL
> STEP 1: EXTRACT REQUIREMENTS FROM PROMPT:
> example of phrase with rules/requirements extracted by the llm or jev model from the prompt:  
> - original prompt: "the colors are horrible. let's improve it a little. the loading screen background should be blue. change it and rebuild. then open the web site in chrome for me to see.". CONTEXT (previous prompts): "We implemented the loading screen, but we need to improve the style. Let me see how is it now."
> - jev extracted extracted phrase: "the loading screen background should be blue":
> STEP 2: CHECK IF THE RULE ALREADY EXISTS IN THE PRRD.MD. POSSIBLE OUTCOMES OF CHECKING WITH JEV:
> 1. example of duplicate: "make the background color of the loading dialog of a shade of blue"
> 2. example of a previous version: "the background of the load panel must not be transparent."
> 3. no results from jev found.
> STEP 3 : CHANGES MADE TO PRRD.MD (llm reformulation, adding, update, merge, etc.):
>  - case 1: no change, nothing written  
>  - case 2: "the background of the load panel must not be transparent and it should be of color blue".  (previous version found by jev, the llm rewrite it to merge with the previous version)
>  - case 3 (no preexisting version or duplicate found): "the loading screen background should be blue" (no reformulation)
> Note that the form of the preexisting rule is always the one preserved when possible.
> Be sure to write this down in the TRDD."
* What the directive fixes (it is the specification; the wording of this line is the reading of this session). Step 1: Jev or a free LLM model extracts the requirement phrase from the prompt, with the previous prompts as context. Step 2: the phrase is checked with Jev against PRRD.md, with three outcomes: a duplicate, a previous version, no result. Step 3: a duplicate writes nothing; for a previous version the LLM rewrites the rule to merge the new phrase into it; with no result the phrase is added with no reformulation. "Note that the form of the preexisting rule is always the one preserved when possible."
* State of the llm-ext commands BY THOSE CARDS; nothing here was run by this session. Extraction: `classify requirements` (card S5KOOT2S; not in release 14.2.0). Context: `classify label --context` (card WYY3SPDX, commit 3d089c03); the same for filter, find and compare is card 7ZA3EE6Z. Step 2a: `classify find` ranks the nearest rules and says whether the phrase exists; its json mode takes 2 to 250 candidates. Step 2b today: one `classify label` per candidate rule with the classes duplicate, updated_version and new; the reference sends the top 3 of the ranking to 2b even when find answers absent, merges with the candidate labelled updated_version at confidence 0.6 or more, and asks the user when two or more qualify. Gap TRDD-LFTQCFUX (todo, not built): one command that returns the three outcomes. Gap TRDD-PN7F00RF (backburner, not built): extracting the rules of a real PRRD.md into candidates, and a pre-filter above 250 candidates. Deduplication of a list: `llm sem-deduplicate`, which runs on an LLM, not on Jev. Step 3: `llm ask` on a free profile, which writes a report and never edits PRRD.md; cases 1 and 3 need no LLM call. TRDD-EB1XGLMJ: by that card, for llm-ext 14.3.0 (published 2026-11-15), one smoke test (`classify filter` on 3 items) was answered by the local decider after the remote call failed, and llm-ext never starts the local decision server. The installed build is later; one `classify ping` is owed before the converter relies on that fallback.
* Consequences for this card, the reading of this session, open to the USER's correction. (1) INFERRED, the prrdgrep source was not read for it: the first half of the gap of TRDD-PN7F00RF (extracting the rules of a PRRD.md) can be covered on this side, because prrdgrep parses the rules of a PRRD and the converter can pass them to classify as candidates. The second half, a pre-filter for a PRRD with more than the 250 candidates one `classify find` call accepts, stays open. (2) OPEN QUESTION for the USER, asked on 2026-11-18 and not answered: the drafts of 2026-11-03 ask for two different Jev requests (a duplicate check and a version check), each holding one candidate and one existing rule; the directive of 2026-11-04 names three outcomes of the check and does not say how many requests produce them; the llm-ext reference built on it uses one check (a ranking by `classify find`, then one `classify label` with three classes per candidate rule, which also holds one phrase and one existing rule). Nothing is decided. The USER said on 2026-11-18 that the llm-ext commands were made "exactly for this", which points to the recipe of the reference; the two-request order may equally be a deliberate choice of one focused question per request. The acceptance line "Run 1 and run 2 are different requests" stands until the USER answers. (3) Haiku keeps the work the USER gave it on 2026-11-18 (correct and expand the draft into concise one-line rules, split joined rules, and the merge of case 2); `classify requirements` can tell Haiku which sentences are requirements, to be decided in the design.
* Checked by this session on 2026-11-18: the installed llm-ext is 14.6.4, and `llm-ext classify --help` lists 16 actions, among them requirements, find, label, compare, filter, extract and ping. None of them was run by this session.
