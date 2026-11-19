---
prrd-version: 0.1
updated: 2026-11-18T13:57:43+0100
project: "3-pillars-tasks-management"
project-id: 3-pillars-tasks-management
canonical-source: "design/requirements/PRRD.md"
mirrors: []
highest-rule-number: 62
---

# Project Requirements & Rules

The rules of this project are the entries of the two tier lists below; while both lists are empty there are no project rules here. Create a rule
with `prrdgrep add silver "<text>"`; golden rules are the USER's (`prrdgrep add golden "<text>" --user`).

## 🥇 GOLDEN — set by the USER (immutable to any agent)

- **G1.1** — The plugin is a self-contained, self-sufficient task management system. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:08+0100, updated:2026-11-19T04:14:08+0100}
- **G2.1** — The plugin is a drop-in task manager that installs in any Claude Code at local or user scope. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:09+0100, updated:2026-11-19T04:14:09+0100}
- **G3.1** — Once installed, the plugin handles the task management of the user automatically. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:09+0100, updated:2026-11-19T04:14:09+0100}
- **G4.1** — The plugin handles task management from the requirements to the TRDDs. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:09+0100, updated:2026-11-19T04:14:09+0100}
- **G5.1** — The plugin ships a kanban viewer. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:09+0100, updated:2026-11-19T04:14:09+0100}
- **G6.1** — The kanban viewer is read-only; editing is out of scope for now. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:09+0100, updated:2026-11-19T04:14:09+0100}
- **G7.1** — The plugin is independent from ai-maestro. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:10+0100, updated:2026-11-19T04:14:10+0100}
- **G8.1** — The plugin README never mentions ai-maestro. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:10+0100, updated:2026-11-19T04:14:10+0100}
- **G9.1** — The plugin is independent from the janitor plugin. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:10+0100, updated:2026-11-19T04:14:10+0100}
- **G10.1** — The plugin README never mentions the janitor plugin. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:QOTJU5XU, created:2026-11-19T04:14:10+0100, updated:2026-11-19T04:14:10+0100}
- **G11.1** — The plugin enforces a development method. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:11+0100, updated:2026-11-19T04:14:11+0100}
- **G12.1** — The requirements-draft mod is the entry of new requirements into the development process. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:11+0100, updated:2026-11-19T04:14:11+0100}
- **G13.1** — The requirements-draft mod is how the human developer communicates requirements to the agents. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:11+0100, updated:2026-11-19T04:14:11+0100}
- **G14.1** — Golden rules are made through the requirements-draft mod. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:11+0100, updated:2026-11-19T04:14:11+0100}
- **G15.1** — The requirements-draft mod is part of this plugin, not of the mods-expert-developer plugin. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:11+0100, updated:2026-11-19T04:14:11+0100}
- **G16.1** — The mod saves each message the user marks with the save as requirement draft button as a requirement draft. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:12+0100, updated:2026-11-19T04:14:12+0100}
- **G17.1** — Requirement drafts are saved in the design/requirements-drafts/ folder of the project. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:12+0100, updated:2026-11-19T04:14:12+0100}
- **G18.1** — The mod passes the words of the user to an agent that identifies the specific rules in them. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:12+0100, updated:2026-11-19T04:14:12+0100}
- **G19.1** — The mod redacts secrets from the text of a draft before the draft is converted to rules. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:12+0100, updated:2026-11-19T04:14:12+0100}
- **G20.1** — A Haiku subagent converts the drafts to rules, working asynchronously. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:13+0100, updated:2026-11-19T04:14:13+0100}
- **G21.1** — The agent corrects typos and grammar errors of the draft. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:13+0100, updated:2026-11-19T04:14:13+0100}
- **G22.1** — The agent improves the wording of each candidate rule. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:13+0100, updated:2026-11-19T04:14:13+0100}
- **G23.1** — The agent phrases each candidate as a requirement rule or as a properties, attributes or measures definition. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:13+0100, updated:2026-11-19T04:14:13+0100}
- **G24.1** — The agent finds each requirement inside unrelated text such as small talk, code snippets and other instructions, even when it is one phrase of a long prompt. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:14+0100, updated:2026-11-19T04:14:14+0100}
- **G25.1** — The agent recognizes multiple requirements in one prompt, as separate phrases or as clauses joined by and, and files each as a separate numbered rule. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:14+0100, updated:2026-11-19T04:14:14+0100}
- **G26.1** — The agent receives the previous 2 or 3 drafts as context, in the original conversation order and not in the order they were marked. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:14+0100, updated:2026-11-19T04:14:14+0100}
- **G27.1** — The agent recognizes when a prompt holds no new rule and adds nothing. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:14+0100, updated:2026-11-19T04:14:14+0100}
- **G28.1** — The agent breaks each draft into atomic, extremely specific and well defined rules. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:14+0100, updated:2026-11-19T04:14:14+0100}
- **G29.1** — A rule may include examples or references to external files such as interfaces, contracts, required APIs, design mockups, color palettes or style samples. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:15+0100, updated:2026-11-19T04:14:15+0100}
- **G30.1** — Each rule is clear and defined enough for an agent to compare its work against it and decide whether it is done. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:15+0100, updated:2026-11-19T04:14:15+0100}
- **G31.1** — The requirements-draft mod digests complex designs that define only boundaries or usage cases into rules. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:15+0100, updated:2026-11-19T04:14:15+0100}
- **G32.1** — Each rule is one concise line. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:15+0100, updated:2026-11-19T04:14:15+0100}
- **G33.1** — Each rule has its own number. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:16+0100, updated:2026-11-19T04:14:16+0100}
- **G34.1** — Each rule carries two datetime stamps: created for its first creation and updated for its last change. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:16+0100, updated:2026-11-19T04:14:16+0100}
- **G35.1** — Datetime stamps are in ISO 8601 with the local offset. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:16+0100, updated:2026-11-19T04:14:16+0100}
- **G36.1** — Each candidate rule is short enough for the classifier, but not too short. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:16+0100, updated:2026-11-19T04:14:16+0100}
- **G37.1** — The agent does not read the whole PRRD.md to check a candidate rule. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:16+0100, updated:2026-11-19T04:14:16+0100}
- **G38.1** — Each candidate rule is checked against the existing rules with the Jev classifier through the llm-ext classifier commands. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:17+0100, updated:2026-11-19T04:14:17+0100}
- **G39.1** — Each classifier request holds only the candidate rule and one existing rule. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:17+0100, updated:2026-11-19T04:14:17+0100}
- **G40.1** — The duplicate check and the version check are separate requests with separate prompts and two different classifier modes. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:17+0100, updated:2026-11-19T04:14:17+0100}
- **G41.1** — A candidate that duplicates an existing rule changes nothing and writes nothing. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:17+0100, updated:2026-11-19T04:14:17+0100}
- **G42.1** — A candidate that is a new version of an existing rule, with changes, additions or removals, updates that existing rule. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:18+0100, updated:2026-11-19T04:14:18+0100}
- **G43.1** — When a rule is updated, the form of the existing rule is preserved when possible. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:18+0100, updated:2026-11-19T04:14:18+0100}
- **G44.1** — A candidate with no duplicate and no earlier version is added as a new rule with a new number; no existing rule is reformulated. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:18+0100, updated:2026-11-19T04:14:18+0100}
- **G45.1** — Drafts are converted to golden rules only after the integration, update and deduplication process. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:18+0100, updated:2026-11-19T04:14:18+0100}
- **G46.1** — Converted rules are added to design/requirements/PRRD.md as golden rules. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:18+0100, updated:2026-11-19T04:14:18+0100}
- **G47.1** — The integration, update and deduplication process is built as a mod. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:19+0100, updated:2026-11-19T04:14:19+0100}
- **G48.1** — The PRRD rule grammar stays unchanged and the metadata block in braces is appended after the rule text. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:19+0100, updated:2026-11-19T04:14:19+0100}
- **G49.1** — The mod adds the metadata block at the end of each rule it writes. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:19+0100, updated:2026-11-19T04:14:19+0100}
- **G50.1** — The metadata of a rule indicates whether the rule has been converted to a TRDD card. {converted-to-trdd:false, need-specs:true, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:19+0100, updated:2026-11-19T04:14:19+0100}
- **G51.1** — The metadata block of a rule carries the keys converted-to-trdd, need-specs, specs-written and implemented, each true or false. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:20+0100, updated:2026-11-19T04:14:20+0100}
- **G52.1** — The metadata block may carry other keys when needed. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:20+0100, updated:2026-11-19T04:14:20+0100}
- **G53.1** — Only the mods-expert-developer agent develops a mod. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:20+0100, updated:2026-11-19T04:14:20+0100}
- **G54.1** — The mods-expert-developer agent designs and develops every mod of the plugin. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:20+0100, updated:2026-11-19T04:14:20+0100}
- **G55.1** — No MCP is allowed in the plugin, ever. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:20+0100, updated:2026-11-19T04:14:20+0100}
- **G56.1** — An MCP being integrated is converted to something else, such as a native mod tool, a skill, a CLI binary or a Python script. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:21+0100, updated:2026-11-19T04:14:21+0100}
- **G57.1** — Native mod libraries are preferred to skills and to external scripts. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:21+0100, updated:2026-11-19T04:14:21+0100}
- **G58.1** — Every function of a mod can be switched on and off by the user or by the agent. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:21+0100, updated:2026-11-19T04:14:21+0100}
- **G59.1** — Every mod can switch on a debug log that tracks errors, warnings and similar events. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:21+0100, updated:2026-11-19T04:14:21+0100}
- **G60.1** — The debug log is redacted from secrets. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:22+0100, updated:2026-11-19T04:14:22+0100}
- **G61.1** — prrdgrep creates a new rule and modifies an existing rule with distinct commands. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:22+0100, updated:2026-11-19T04:14:22+0100}
- **G62.1** — prrdgrep never appends a new rule to an existing rule. {converted-to-trdd:false, need-specs:false, specs-written:false, implemented:false, source:N1WOZXB3, created:2026-11-19T04:14:22+0100, updated:2026-11-19T04:14:22+0100}

---

## 🥈 SILVER — revisable without USER approval

- **S63.3** — The 3-pillars plugin ships a mod that lets an agent change the session permission mode on its own, bypassPermissions included (TRDD-DWX70ZX6). {converted-to-trdd:true, need-specs:true, specs-written:false, implemented:false, created:2026-11-19T18:57:40+0100, updated:2026-11-19T19:02:37+0100}

- **S64.3** — The 3-pillars plugin ships a mod that assigns the next TRDD of each kanban column to the main agent or to a subagent, with a default model and effort per column (TRDD-8JXC8AJL). {converted-to-trdd:true, need-specs:true, specs-written:false, implemented:false, created:2026-11-19T18:57:40+0100, updated:2026-11-19T19:02:37+0100}

- **S65.3** — When an external identification and approval system is interfaced, the kanban-assign mod follows the instructions of its MANAGER and CHIEF-OF-STAFF agents before the default per-column table (TRDD-8JXC8AJL). {converted-to-trdd:true, need-specs:true, specs-written:false, implemented:false, created:2026-11-19T18:57:40+0100, updated:2026-11-19T19:02:37+0100}

---
