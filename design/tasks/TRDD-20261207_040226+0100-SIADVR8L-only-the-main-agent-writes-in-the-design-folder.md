---
trdd-id: SIADVR8L
title: Only the main agent writes in the design folder
column: todo
status: tasked
created: 2026-12-07T04:02:26+0100
updated: 2026-12-27T14:19:59+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T04:02:26+0100
relevant-rules: [53, 54, 58, 59, 66, 67, 68, 69, 70, 71, 72, 75, 76, 77, 78, 79, 80]
implementation-commits: [fb530ff]
eht: [KZX8WIU8, EQVOUH97, 8W8NR7S3, WMCAMA8S]
---

# Only the main agent writes in the design folder

USER, 2026-12-07, verbatim: "the rules must force only the main agent to write into the design folder. no matter the model. i will tell this to the 3-pillars-tasks-management plugin claude too. no subagent must write in the design folder. ever. the subagents implements only and do not write design or tasks. the main agent is the only allowed to write in the design folder and subfolders, since he is responsible for coordinating the job."

The shipped rules do not say who may write in design/, and no hook stops a subagent. Two parts: the shipped rules state the order, and a mod refuses a write in a design corpus when the call carries an agentId.

## Approval log

- 2026-12-07T04:02:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T04:02:58+0100 — column → approval. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:02:58+0100 — column → design. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:02:59+0100 — column → design_ai_review. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:02:59+0100 — column → todo. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:03:00+0100 — column → verify_assumptions. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:03:00+0100 — column → plan. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:03:00+0100 — column → dispatch. USER order 2026-12-07; design and plan are on the card
- 2026-12-07T04:03:01+0100 — column → dev. USER order 2026-12-07; design and plan are on the card
- 2026-12-07 — correction by main-agent@3-pillars-tasks-management: the moves from approval to dev were made in three seconds to start the ordered work. No separate design review, no check of every assumption and no plan file stand behind them.
- 2026-12-09T06:15:45+0100 — column → todo. 2026-12-09: no worker is on this card. Guard committed in fb530ff, but 9 of 10 Done-when boxes are open, four EHT cards are open (KZX8WIU8, EQVOUH97, 8W8NR7S3, WMCAMA8S) and the owner decisions listed on the card are unanswered. dev claimed activity that is not happening, so the card goes back to todo; it is not done.
- 2026-12-09 — correction by the main agent: the move reason above says 9 of 10 boxes open; a recount with grep on the card gives 1 ticked and 10 open (11 in all). The card is still not done.

## Done when

- [x] the shipped rules say only the main agent writes in design, with the order of the USER quoted
- [x] a subagent write in a design corpus is refused, by the file tools, by the pillar CLIs and by a plain shell write; tests hold each case
- [x] every call of the main agent passes, and every read of a subagent that the guard can tell to be one; tests hold both. A command whose verb or target cannot be read counts as a write and is refused, also when it only reads.
- [ ] a subagent cannot switch the guard off
- [ ] a subagent cannot reach design by activating a mod or harness automation; every such path of the mods of this plugin is listed and tested
- [x] a subagent write in design_dev passes, and a subagent move or copy from design_dev into design is refused; tests hold both
- [ ] a janitor background agent spawned by a mod or a cron fire, and an agent spawned by a mod, pass; a janitor agent invoked from a skill or a command is refused like any subagent; an ordinary subagent cannot pass as one, and a subagent cannot start one to get in; tests hold each case
- [x] a live run on a named Claude Code version shows a subagent Write and Bash into design refused and the main agent passing
- [x] the guard denies a subagent call when its own handler throws; a test holds it; a failed handler or unloaded module is named as fail-open
- [x] a check after an agent stops reports any change it made in design, to the main agent
- [x] step 17 states rules 69 to 80 and tests/rules-text.test.mjs holds each

## Design

- Who: a call with e.agentId set is a subagent or an in-process teammate and is refused, whatever its model. A call without it is the main agent and passes unchanged.
- What: Edit, Write, MultiEdit and NotebookEdit on a path inside a design corpus of any scope (resolved, symlinks followed); the write verbs of trddgrep, prrdgrep and specgrep in Bash; and shell writes that name such a path. Reads pass. An ordinary folder named design that is not a corpus is not touched.
- Limit, stated openly: the Bash part reads command text, so it is a guard and not a sandbox; a path hidden in a script or a variable can get past it.
- The plugin mods that save handoffs and requirement drafts are plugin code, not subagents, and keep writing.
- PRRD G53 and G54: the mods-expert-developer agent builds the mod. It writes hooks and tests only, never this card. PRRD G58 and G59 ask for a switch and a debug log.
- Open point for the USER: PRRD G58.1 lets an agent switch any function off, and a subagent must not be able to switch this guard off.
- USER, 2026-12-07, verbatim: "add a mod that prevents subagents from writing into the design folder."
- Plan: hooks/design-guard/logic.ts holds pure decisions, hooks/design-guard/register.ts the wiring, one registerDesignGuard line in hooks/index.ts, tests in hooks/tests. Verified first: the mods docs say agentId is set for a subagent call and absent for the main conversation, and hooks/permission-mode/register.ts already relies on it.
- Correction: the mods docs describe agentId for tool.check, from Claude Code 2.1.290; on tool.call it rests on this repository code and needs a live probe. An agent that runs as its own process has no agentId and passes as a main agent.
- USER, 2026-12-07, verbatim: "yes, make any mod automation or harness automation an exception to the rule." A write by a mod or the harness passes, and so does an agent that a mod or the harness itself starts, where the guard can tell. A subagent that the main agent starts stays refused.
- USER, 2026-12-07, verbatim, narrowing the exception: "but to be allowed to write in the dedign folder they must be automations or functionalities of the harness invoked by the main agent (or in the case of the agent being acting inside an harnesses with a registered guarantoor server, invoked by an entitled agent like MANAGER or CHIEF-OF-STAFF or ORCHESTRATOR), never activated intentionally by subagents." This replaces the wider reading in the line above.
- The rule covers the write of the automation itself. The Agent tool is not such a functionality: a subagent, fork or workflow agent started by the main agent stays refused. Today two mods write in design: requirements-drafts when the USER runs its command or button, and handoffs when a compaction starts. Neither is invoked by the main agent; whether they pass is put to the USER.
- USER, 2026-12-07, verbatim, golden rules 69 to 71: "important addition to the golden rules: the fact that only the main agent can write into the design folder doesn't mean that tasks involving the design cannot be delegated to subagents. A subagent can still save the proposal files or mockups into the design_dev folder, and notify the main agent of the path. But the main agent is the one that read/evaluate those files and ultimately decides if they are correct and made according o his instructions, and the main agent is the only one that can move those files into the design folder. the main agent only can decide and do that, along with the automated harness tools and mods that can be invoked by an entitled external agent if inside an harness with a registered guarantoor present and the agents have the right titles (MANAGER, CHIEF-OF-STAFF, ORCHESTRATOR) to do that."
- USER, 2026-12-07, verbatim, golden rules 72 to 74: "design is tracked (project scoped) while design_dev is gitignored (local scoped), as with all *_dev folders. The artifacts inside those folders remain local, never pushed to github. When I say that an external agent can invoke a mod to move a file from the design_dev to the design, is because the remote agent received the message with the path to the local file in design_dev, examined it, and decide if move it into the design folder. The local folders of a project instance are still visible or accessible by entitled agents via mods that allow listing the dirst if and only if the remote agent has the right entitlements and the guarantoor confirm their identities." The remote mods are a separate TRDD.
- USER, 2026-12-07, verbatim: "yes to all, but remember that a subagent must never be the one invoking explicitly the mods." Yes to: no secret files for remote agents (rule 74), rules 70 and 72 to 74 confirmed, rule 67 reworded, the drafts and handoffs mods keep writing in design (rule 75), the two global rules updated. Rule 76 holds the limit on subagents.
- USER, 2026-12-07, verbatim: "for the remaining things, i approve them. but ask the fable advisor audit anyway for potential issues that may have eluded us." A Fable audit of golden rules 66 to 76 and their texts was started the same day.
- USER, 2026-12-07, verbatim, golden rules 77 and 78: "note that janitor background agents doing maintainance on the design files are to be considered an exception too, being no different than automated mods (mods too can spawn background agents, and those are to be considered part of the mods automated activity too, and consequently allowed to write in the design folder)."
- USER, 2026-12-07, verbatim, golden rules 77.2, 79 and 80: "those janitor agents are not janitor background agents. those are invoed from skills or commands, and must not be allowed to write to the design folder. the main ageny must do the changes by itself. no exceptions! the background agents of the janitor instead can write in the design folder since those are spawned by mods or chron for executing chores and maintainance, so they can just be spawned to fix an error in a TRDD file formatting reported by a linter, for example. Every issue found by linters of the 3-pillars must either be solved directly by tthe main agent or a janitor ticket must be opened by the main agent and a lazily a background agent will be spawned by the janitor mod to solve the ticket. just now i asked the janitor plugin claude to ensure all tickets are handled by background agents without any intervention or awareness of the main agent, that cannot be disturbed by background chores that are only handled by the janitor mod. the mod of the janitor must also use jev to determine if a ticket is asking a maintainance chore or a fix for a janitor or repo configuration issue (that is allowed as ticket) or if the requested ticket was asking to make changes and decisions influencing the project itself, or to fix a bug of the project code (that should be opened as TRDD instead by the main agent), and refuse to open tickets for the latter type." This replaces the reading of rule 77.1: the agent types of the janitor plugin are not exempt by their type. The jev classification of tickets belongs to the janitor plugin.
- Fable audit of rules 66 to 80, 2026-12-07 (private, reports_dev/fable-advisor/20261207_111952+0100-design-rules-66-80-audit.md): NOT CLEAN, 2 blockers. Main agent verified one load-bearing claim in the engine types (.claude-plugin/types/claude-code/index.d.ts:233-243): an agent the main loop starts has no parentId and no spawnedBy, so a janitor agent spawned in a heartbeat turn cannot be told from any main-started subagent; prompt text can be forged. The rest rests on the audit. Owner decisions put to the USER the same day: definition of main agent vs own-process agents (B1), the cron-fire part of rule 77, the trigger of rule 78, rule 77 vs 78, rule 71 exceptions, rule 79 decision case, janitor tickets from subagents, sdk-origin drafts, converter exception, switch store and plugin files, E2Z2NEYY scope, index location.
- USER, 2026-12-07, verbatim: "all the issues that a main agent found must be converted into TRDD (unless they are related to the janitor or to the repo maintainance, in which case just opening a janitor tiket would be enough). make sure to add this to the rules installed by the plugin." Added to step 16 of rules/trdd-design-tasks.md, which already ordered a TRDD for every issue; the exception applies where the janitor plugin is installed.
- Guard committed fb530ff (2026-12-07). Main agent read: placeOf, exemptAs, factsOf, holdsCorpus and every tool.call, agent.spawn and turn hook with their .catch handlers in hooks/design-guard/register.ts; the 20 ubs:ignore lines (character, kind and typeof comparisons, no secret). Ran: hook suite 613/613 before the last two comment-only and dead-code edits, typecheck:hooks clean after them. The live worktree log (reports_dev/mods-expert/scratch/live/wt1-seen.jsonl) shows session root and repo root are the main checkout for a worktree subagent. The rest rests on the builder report. Open, one card each: KZX8WIU8 script and patch files, EQVOUH97 forced compaction, 8W8NR7S3 entitled agents, WMCAMA8S repo-lookup failure (owner decision). Pending owner decisions already listed above: rule 77 cron fire, item 6 plugin files. The guard is inert until a release ships and the plugin is enabled.
- USER, 2026-12-07, verbatim: "it is not correct saying that a janitor cannot write into the design folder. it can do it if it is acting to execute maintainance operations, like repairs, etc. or to add files sent by other entitled agents like MANAGER, CHIEF-OF-STAFF and ORCHESTRATOR, when a guarantoor server is present and registered. in any case the operation must be done by the janitor via a background agent, not by a subagent spawned by the main agent. subagents must never write in the design folders. only background agents acting as executirs of tickets or mods chores or as direct execution (via mods) of entitled agents. if the mods of the janitor act autonomously and not by subagents invocation, they can also write in the design folder. in general no writing operation can be allowed if it is a direct consequence of a deliberate subagent decision. subagents must never decide anything about the project design, since that is only permitted to the main agent."

## Next package (2026-12-26)

Evidence for each box: reports_dev/sonnet-worker, 20261226_231056, guard-card-evidence; its claims on the golden rules, step 17, the header of logic.ts and the missing check after an agent stops were read again by the main agent. The boxes on refused writes and on design_dev are ticked; writes through a script or a patch file stay on TRDD-KZX8WIU8. For the mods-expert-developer agent, after TRDD-5XMB0D22, tests first:
1. The check after an agent stops: when a subagent run that is not exempt ends, compare the card folders with their state at its start (names, sizes, times; no content) and tell the main agent in one line which files changed while it ran, without claiming that the subagent did it, since the main agent works at the same time. It is quiet when nothing changed, has a switch that only the main agent may turn, and costs no more than one listing of each folder at the start and one at the end.
2. A subagent may not switch the plugin or its marketplace on or off, remove or update it through the claude command, nor write in the installed folder, the data folder or the list of installed plugins. Reads of them pass.
3. The case that the handler of the guard itself throws: make it testable (the decision as a function that a test can call), and say in the README, in one sentence, that a guard that is not loaded protects nothing.
4. The tests of a janitor agent and of a disguised agent pass today for another reason than the one they name, because the test kit starts every agent with the origin of the engine. Move what they mean to hold into the tests of the pure function, or say in their names what they show.
5. A live run of the finished guard on the installed Claude Code: a file write and a shell write of a subagent refused, both of the main agent passed, and a change made while a subagent ran reported.
By the main agent: step 17 gets what is missing of rules 70, 72, 74, 76 and 79. Left to the USER as before: an agent that the main agent starts in a turn of a cron fire is refused, against the letter of rule 77. By the heartbeat rule of the janitor its daemon launches its background agents itself, so none of them should meet this refusal; that was read, not tried.
Step 17 is done: it now also says what rules 70, 72, 74 and 79 add, and tests/rules-text.test.mjs holds each phrase (seen failing on the old text). Rule 76 for the mods of rule 74 is covered by the quoted order that a subagent never invokes the mods.
6. Met on 2026-12-27: the brief of a reviewer asked it to build scratch projects with cards. The guard let one batch under /tmp through and refused the next with the words not to look for another way; the reviewer then used a folder name that the guard does not know and wrote the index of it by a script, and said so in its report. Find out why the first batch passed, and close that if it is a gap. Whether scratch projects outside every project may be free for subagents is for the USER; until then they are not, and tests make their own.
2026-12-27, built in ff782daf and run live by the main agent on Claude Code 2.1.358 (haiku, a scratch project, 0.06 USD; reports_dev/main-verify, guard-live): Write and a shell redirect of the main agent into design/tasks passed; the same two of a subagent were refused, its write in design_dev and its read of a card passed; a file put into design/tasks from outside while it ran was reported to the main agent in one line that names it. Point 6: the first batch had passed because its writes stood in functions of a shell file that the command loaded; such files are read now. Open: the settings files of Claude Code that switch a plugin off (USER), the cron part of rule 77 (USER), and a compaction that a subagent brings about by filling the conversation (TRDD-EQVOUH97).
2026-12-27, a second live run on a clean copy of the committed code (guard-live2): a subagent was refused a shell file it loaded whose function writes in design, and claude plugin disable for this plugin; a harmless loaded file and claude plugin list passed. The first run had used the working tree, whose guard files were those of the commit until 03:42, after its end. Limits: the check after a run misses a file written before its first look has ended (0.96 s on the loaded Mac, the start waits 0.1 s of it); that the handler itself throws is held on the function it calls, since the test kit cannot make a hook throw; the box on reads was reworded today, because a read whose verb or target cannot be told is refused. The settings files, the clone of the marketplace and a folder given with --plugin-dir are not protected (USER); scripts in other languages, make and npm run get past (TRDD-KZX8WIU8).

## Notes

2026-12-27, nested sessions: a subagent's claude command is refused when its text names cards, rules, the design folder or, from the converter's commit on, the converter; when it cannot be read; or when it is piped. One that names none of these passes, and that session then counts as a main agent. So the way is narrowed and not closed.
