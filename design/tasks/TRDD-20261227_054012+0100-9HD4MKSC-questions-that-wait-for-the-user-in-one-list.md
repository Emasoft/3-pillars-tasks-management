---
trdd-id: 9HD4MKSC
title: questions that wait for the USER, in one list
column: backburner
status: tasked
created: 2026-12-27T05:40:12+0100
updated: 2026-12-28T02:01:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-27T05:40:12+0100
---

# questions that wait for the USER, in one list

The questions of the main agent that only the USER can answer, in one place, so that none is lost when a session is compacted. An answer goes to the card it belongs to, and its box is ticked here.

## Acceptance

- [x] the author of the guarantor contract stopped working on 2026-12-26 at 22:56: did the USER stop it, or may it go on (TRDD-BKF4CA49)
- [ ] the defaults of handoffs and drafts listed on TRDD-O6M1L71T, and the five cases without a handoff, are as the USER wants them
- [ ] whether managed settings of an organization matter for this plugin (TRDD-O6M1L71T)
- [ ] whether the check of AIM_AGENT_NAME may stay
- [ ] whether the Exit button or a key closes the kanban page in Herdr (TRDD-951WLVZB)
- [ ] whether the explanation of golden and silver rules becomes golden rules, against S63 to S65 and G14 (TRDD-RJS52J9V)
- [ ] whether subagents may make scratch projects with cards outside real projects
- [ ] whether the write guard also refuses changes to settings files, the marketplace clone and a --plugin-dir folder (TRDD-SIADVR8L)
- [ ] whether it is right that a janitor agent started by a timer may write cards and the same one started by the main agent may not (TRDD-SIADVR8L)
- [x] which folder is meant in GitHub issue 22
- [ ] what happens with ai-maestro pull request 193 and the branch that was made around the git guard
- [ ] rule G86.3 (TRDD-LGAAA3IQ)
- [ ] the words of the USER that TRDD-J29UO1OT, TRDD-53PCVAL1 and TRDD-44VKC4GW wait for
- [ ] the change of the pre-commit hook (TRDD-1WZMAA99)
- [ ] whether the key names AGENTROUTER_API_KEY and BAI_API_KEY are right
- [ ] the stray link in node_modules
- [ ] whether the janitor project is told about changes of the shared rules, and TRDD-98ZBVC5D
- [ ] the open points O-1 to O-13 and section 17 of the guarantor contract, once its next revision has passed its audit
- [ ] whether the plugin is installed for the whole user instead of this project alone
- [x] whether a false mandated-by on an archived card may be lowered, against the ruling of 2026-09-24 that an archived TRDD never changes (GitHub issue 77, TRDD-3QXDD87D); refused until the USER says so
- [ ] which classifier the converter of drafts may use (TRDD-WYTB5TM5): the free one, local-decision, needs the mlx-decision server, which does not run on this Mac; or-jev costs about 0.00005 dollars a check. Until the USER says so only the free one is used, and the converter stays off
- [ ] whether one check of a draft against a rule is enough (TRDD-WYTB5TM5, U3): rule-check of llm-ext takes no single question per request, and two separate requests for each comparison work only up to 8 rules
- [ ] whether the converter may write golden rules with --user when nobody typed anything (TRDD-WYTB5TM5, U2): with its switch on, each draft that the USER saved becomes golden rules by itself, and the main agent may turn that switch on too
- [ ] guarantor contract (TRDD-BKF4CA49, GitHub issue 21), ruled by the main agent on 2026-12-27 and open to change: a proposal may be put into archived/ without an approval, as long as a check reports it; and agents that share one OS user get no folder of a group, which shuts out agents of AI Maestro that run that way
- [ ] GitHub issue 21: must the folder of a group be hidden from a non-member, or only refused? The directive of the USER of 2026-09-12 says "The folderss of other groups must be invisible and inaccessible to him"; the header of src/lib/pillar/group-folders.ts says that the folder need not be hidden, and names TRDD-VHTTXPUE of AI Maestro as the record of the owner, which was not read here. The contract, revision 4, only refuses
- [ ] guarantor contract, revision 5 (TRDD-BKF4CA49), ruled by the main agent on 2026-12-27 and open to change: a project that lies inside another git repository can be protected only when that outer repository is the one that is bound (S4 of the fourth audit)
- [ ] guarantor contract, O-16 of revision 7: on a machine with one account every agent and the USER share an OS user, so in a guaranteed project no approval of the USER passes the notary, and there is no judge and no group. Keep that, or let the claim of a shared OS user hold only the groups that all its agents are in, or do not judge the isolation of the USER, whose acts need presence anyway
- [ ] guarantor contract, O-18 and O-19: the groups folder is also known by its name on every disk; and a project in a home whose .claude the caller may not look at is refused
- [ ] guarantor contract, O-20: harmless projects that are refused all the same (a project inside a covered one, a link below an outer repository, a .git entry that is no repository)
- [ ] guarantor contract, O-21: a groups folder that is itself a link. By default its target does not count, which is the less strict choice: a groups folder moved behind a link lies open at its real place. The other choice locks out every project below the target. The tools of today do the second

## Answers

2026-12-27, the USER, chosen from options: (1) the guarantor contract goes on ("Go on with the contract"): revision 4 is written and audited again by the Fable advisor, no code before it passes; who stopped the author on 2026-12-26 stays unknown (TRDD-BKF4CA49). (2) GitHub issue 22: the folder ~/.claude/3-pillars/design/ for a user in no group stays ("Keep it"). (3) GitHub issue 77: a mandated-by on an archived TRDD is not lowered ("No, archived stays frozen").

## Approval log

- 2026-12-27T05:40:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
