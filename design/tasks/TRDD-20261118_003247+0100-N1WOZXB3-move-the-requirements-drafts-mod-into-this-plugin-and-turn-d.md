---
trdd-id: N1WOZXB3
title: Move the requirements-drafts mod into this plugin and turn drafts into golden PRRD rules
column: design
status: tasked
created: 2026-11-18T00:32:47+0100
updated: 2026-11-18T00:37:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T00:32:47+0100
---

# Move the requirements-drafts mod into this plugin and turn drafts into golden PRRD rules

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Nothing is built yet. This card records the USER order, the facts read on 2026-11-18 and the plan.

NEXT ACTION: mint the seven derived cards listed under "Plan", then dispatch step 1 to the mods-expert-developer agent.

Open decisions for the USER. Decisions 1 and 2 BLOCK step 3: the USER wrote an explicit format in the order, so the grammar is not built until the USER answers them. Steps 1 and 2 do not depend on them and proceed. For decisions 3, 4 and 5 the default named is taken until the USER answers, and each is reversible.

1. Rule id format. The order shows `GOLD-34.` as an example. The PRRD grammar this repository parses is `- **G34.1** — <rule text>` (declaration pattern at src/lib/pillar/kinds.ts line 290; citations are written `PRRD G34.1`; numbers are unique across both tiers). Proposed, not taken: keep the existing grammar and append the metadata block to it. The other choice is to change the grammar to `GOLD-34.`, which changes the parser, the lint, every citation and every existing PRRD.
2. Metadata keys and datetime. ANSWERED IN PART on 2026-11-18: the USER allows more keys and names `converted-to-trdd`, `need-specs`, `specs-written` and `implemented` (fourth order below). Reading of this session, for the USER to confirm: `converted-to-trdd` records that a TRDD card was minted from the rule, `need-specs` and `specs-written` track the rule's specification, and `implemented` means the rule's work is done. The third order below used `implemented` for "already converted or not", and the fourth order lists the keys without defining them. Still open: the datetime. The two orders show one `datetime` field in two different patterns (`M99D99Y9999H99M99S99-99GWT`, then `YYYY:MM:DD:HH:MM:SS-HHGWT`), and an earlier order (quoted below) asks for two stamps per rule, the first creation time and the last change time. Proposed, not taken: two fields, `created` and `updated`, in the ISO 8601 form with the local offset that every other 3-pillars date uses (`2026-11-18T00:24:05+0100`). The other choice is one of the two patterns the USER wrote.
3. Authority to add golden rules. The standing rule is that golden rules are USER-only, and `prrdgrep add golden` refuses without `--user` (src/lib/pillar/cli.ts, the `add` case at line 581). The order tells a Haiku subagent to add golden rules. Default reading: the USER's own act of saving a message as a requirement draft is the authority for the rules derived from that draft. The converter gets its own path that checks the source draft, never a blanket `--user`, and every rule it adds names its source draft id, so a wrong extraction can be traced and corrected by the USER.
4. Where the raw drafts are stored. ANSWERED on 2026-11-18 (fifth order below): `<project>/design/requirements-drafts/`. That folder is git-tracked and is pushed with the repository. The mod redacts secret shapes; it does not redact paths, names or email addresses. Drafts are never committed automatically.
5. The drafts already saved under `~/.claude/requirements-drafts/`. ANSWERED on 2026-11-18 (fifth order below): they are moved into the `design/requirements-drafts/` folder of their project of provenance (step 7).

## USER orders (verbatim)

2026-11-11: "why does the stop hook call a computer use mcp??  investigate and fix. then focus on the actual 3-pillars tasks management system and on the two mods to develop with the aid off the mods-expert-developer agent: the kanban mod and the 'save as requirement draft' mod with the changes i said. finish all TRDDs."

2026-11-18: "have you implemented the save as requirement draft mod as part of the plugin? (instead as a separate plugin mod like now)?"

2026-11-18: "ok, then move it out of the mods-expert-developer-plugin and into this plugin, since it belongs to the 3-pillars-tasks-system, not to the mods-expert plugin. use the mods-expert-developer agent to edit and integrate it into the 3-pillars system so it will always save the requirements into the design folder as requirements drafts, and make some haiku subagent work asynch to correct and expand it into a proper requirement rules list (remember: concise, one line per rule, numbered and dates) and add them to the prrd.md of the project as golden rules. also to track whose requirements have been converted to TRDD cards, add an additional metadata after the rule (between {}), to indicate if already converted or not. For example: `GOLD-34. all the toolbar buttons must be green. {implemented:false, datetime:M99D99Y9999H99M99S99-99GWT}`"

2026-11-18: "you can add other metadata is you need to. like: converted-to-trdd:false,need-specs:true,specs-written:false,implemented:false, datetime:YYYY:MM:DD:HH:MM:SS-HHGWT}"

Earlier orders about the conversion ("the changes i said"). They were given on 2026-11-03 in session 09828771-0cfe-4f62-ac5a-8613270f606d of the mods-expert-developer project. The seven messages below were read whole on 2026-11-18 with a JSON-aware extraction of that session, and are given in conversation order with their UTC time. The same extraction matched 12 more distinct messages of that session (3 dated 2026-11-03 and 9 dated 2026-11-04, between 1560 and 12328 bytes each). Those 12 were NOT read. The extraction kept only the messages that hold one of the words requirement, draft, prrd, jev, classifier or golden, and it merged messages that share a timestamp, so a message of that session outside that filter may also hold an order. Reading the user messages of that session without a keyword filter is a prerequisite of step 4.

- 20:07 "you can take example from the /jr-polish mod to see how it polishes the prompt, but you must not forget that it should make it into a rule or a properties/attributes/measures definition before adding it to the prrd.md"
- 20:15 "note that you do not have to just turn the prompt submitted into a rule.. you must also find the rule among many other informations, smalltalk, code snippets, and  instructions that could be unrelated to the rule. sometimes a 4000 chars prompt will only contain the rule to add to the requirements as a phrase towards the end, or mentioned in the middle of the text. also it should understand when multiple requirements are mentioned, either separate phrases or in the same as a sequence of "and.. and.. and also.. ". each of those must be recognized by the model as separate requirements or not, and each separate requirement should be files as a separate numbered rule in the prrd.md"
- 20:19 "but there is more: sometimes the rule is mentioned in parts, split into different prompts. so you must provide the agent with the context, including in the prompt the previous 2 or 3 prompts that the user marked as to be saved as requirements (but not in the order of when they were marked but in the converssation original order)."
- 20:21 "the requirement-drafts i just saved are a perfect example of a sequence of prompts that are actually describing requirement rules. check them out."
- 20:23 "the agent must be able to understand when there are no new rules in the prompt. I would suggest to do a duplicate check with a classifier model like jev on each candidate rule to see if it was a duplicate of an existing rule or if it was an update or change of an existing rule, or simply no rule at all."
- 20:26 "the update option is also why two datetime stamps must be included in each requirement rule: the one of the first creation time and the one of the last change time."
- 20:29 "the use of a classifier like jev to check all the other rules for duplicates or previous versions to update is important, because we cannot affort haiku to read all the prrd.md file every time we add a new rule. it would waste too many tokens. jev will be able to scan each rule and compare to each one the new rule to determine if they are duplicates (first jev run) or different versions of the same rule (second jev run) at a negligible cost."

Rules the USER gave in the same session (18:55 UTC) for mods built in the mods-expert plugin. The mod moved here was built under them, and they are carried into this work:

"in general you must always follow these rules when creating the plugin (rules to add to design/requirements/prrd.md):
- no mcp are allowed in the plugin. EVER! When integrating an mcp always convert it to something else (claude mod native tool, skill, cli binary, python script, etc.).
- prefer using native mods libs to skills or external scripts.
- always make the mod expert developer agent (with opus 5.5 xhigh and the ability to spawn subagents and agent forks of itself and to enable/disable mods functionalities at runtime, configuring the agent frontmatter allowed tools and skill-menu) design and develop the mod. it was created for this.
- always made the mod functions being able to be switched on/off, so the user or the agent can activate only those he/it needs.
- always made a mod able to switch debug log on to track errors, warnings, etc. but redacted from secrets."
2026-11-18 (fifth order): "the existing requirement drafts can be moved in each respective project of provenience, and saved into the design/requirements-drafts/ folder."
How the 2026-11 quotes were checked, on 2026-11-18, against the transcript of the session that wrote this card: the first, second, fourth and fifth orders each match a typed user message, compared as whole lines. The third order (it starts "ok, then move it out") arrived while a turn was running; its opening sentence was found in the raw transcript, and the rest is quoted from that delivery.

## Facts read on 2026-11-18

- This repository holds no requirements-drafts code. A search for the name over src, scripts, hooks, commands, skills, rules, tests and the whole design tree returned no file. `hooks/` holds only `hooks.json`, with two command hooks at SessionStart. This plugin has no hooks module of the kind a mod needs.
- This repository has no `design/requirements/` folder, so it has no PRRD.md yet.
- In the mods-expert-developer repository the mod is these tracked files: `hooks/requirements-drafts/logic.ts` (1143 lines), `hooks/requirements-drafts/register.ts` (395 lines), `hooks/requirements-drafts/footprint-plan.txt`, `hooks/tests/requirements-drafts.test.ts`, `skills/mods-requirements-drafts-list/` (SKILL.md, agents/openai.yaml, scripts/drafts.py), `skills/mods-requirements-drafts-search/` (SKILL.md, agents/openai.yaml), `tests/test_requirements_drafts.py`, and its card TRDD-O5LUMKPW. The skills menu and its catalog also name it.
- The draft file written by the mod carries these frontmatter fields: id, created, project-root, repo, session, message-id, via, surface (`renderDraft` in logic.ts). It has one timestamp. Drafts are written to `~/.claude/requirements-drafts/`.
- No part of the conversion exists there. No agent file names requirements drafts. The two skills list and search drafts. Neither they nor the mod's code name Jev or a classifier.
- The mods-expert-developer repository is on branch `requirements/integrated-mod-controls` with 4 modified files and more than 20 worktrees. Another session may be working there.
- The installed mods-expert-developer plugin is version 0.6.2. No separate drafts plugin is installed.
- `prrdgrep` already has `add golden|silver "<rule text>"`. It mints the next number, writes `- **G<n>.1** — <text>`, and refuses a golden rule without `--user`.

## Plan (one derived card per step, in this order)

1. Port the mod into this plugin unchanged, with its tests. The first question for the mods-expert-developer agent: how a plugin hosts and builds a hooks module, and what this plugin must add for it. Constraint from TRDD-QOTJU5XU: the plugin stays self-contained, so nothing is imported from the mods-expert plugin. `drafts.py` is Python, so decide whether it is kept or ported.
2. Change the save destination to `<project>/design/requirements-drafts/` (decision 4). The list skill, the search skill and the duplicate check read from there.
3. PRRD grammar support for the metadata block after a rule (decisions 1 and 2). The key set is open: `converted-to-trdd`, `need-specs`, `specs-written`, `implemented` and the datetime are the first keys. A change inside the block must not bump the rule version. Covers the parser, lint, validate, show and the edit guard. A project without a PRRD gets one from `prrdgrep init --scope project`.
4. The converter. A Haiku subagent runs in the background and turns drafts into rules: it finds the rule inside unrelated text, splits several rules, reports when a prompt holds no rule, and receives the 2 or 3 previously marked prompts in conversation order as context. A classifier checks each candidate against the existing rules in two runs (duplicate, then earlier version to update). Output: concise, one line per rule, numbered, dated, added as golden rules (decision 3).
5. Lifecycle tracking in the metadata block. `converted-to-trdd` is set to true when a TRDD card is minted from a rule, and the card cites the rule in `relevant-rules:`. `need-specs` and `specs-written` track the rule's specification. `implemented` is set to true when the rule's cards are complete.
6. Remove the mod from the mods-expert-developer plugin. Last step, after steps 1 and 2 are verified here. It needs coordination with the session working in that repository, and a new release of that plugin is the USER's call. Until then the mod in the installed copy is switched off, so a message is not saved twice.
7. Move the drafts already saved under `~/.claude/requirements-drafts/` into the `design/requirements-drafts/` folder of their project of provenance. It runs after step 2. Rules: switch off the mod in the installed mods-expert copy first, so no new draft lands in the old folder; list the drafts again at run time (118 drafts in 16 project roots were counted on 2026-11-18 while the folder was still receiving drafts); decode `project-root` as JSON the way drafts.py does; copy, then compare byte for byte; never overwrite a file that already exists at the destination, report it instead; keep the originals in a dated folder beside the old location until the USER confirms their removal; confirm that the ported mod lists a moved draft as a draft of its project; commit nothing in any project. Defaults for three roots, each open to a USER veto: itab (a git repository with no design folder) and itermbug (no git, no design folder) get a new `design/requirements-drafts/` folder; the one draft whose root is `samples_dev/rd-live` of the mods-expert repository is a test sample of the mod (read whole on 2026-11-18, it begins "Requirement test one") and stays where it is.

## Risks

- The test suite of this repository had 32 failing tests on 2026-11-11 (not measured again since) from the unfinished rewrite of TRDD-QOTJU5XU. The tests of the port are run as single files until that baseline is green.
- A rule extracted wrongly becomes a golden rule that no agent may remove. Each added rule names its source draft, and the USER reviews the rules added.
- Raw prompts in a pushed folder expose whatever the redaction does not cover (decision 4).

## Approval log

- 2026-11-18T00:32:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
