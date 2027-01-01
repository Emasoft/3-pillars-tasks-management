---
trdd-id: PA2DC9T1
title: simulations of the release candidate in a controlled environment
column: dev
status: tasked
created: 2026-12-27T23:31:25+0100
updated: 2027-01-01T17:39:12+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-27T23:31:25+0100
---

# simulations of the release candidate in a controlled environment

USER, 2026-12-27, verbatim: "do some simulations in a controlled environment to decide if there are potential issues."

## Design

A throwaway environment under /tmp with a HOME of its own, made-up projects, and copies of cards; never the real home folder, project or registry. Release 0.5.0 and the candidate (build/next060) get the same input, under the same Node. Every difference is judged one by one: intended (named in a TRDD of this release) or a fault. The pass values are set before the first result.

1. Commands: every verb of the four tools, valid and invalid, on a small corpus, on a copy of the cards of this project (about 820) and on a made-up one of 5,000. Pass: no difference that is not intended; no crash or stack trace; no file changed by a command that exits 2; time within 20% of 0.5.0.
2. Sequences: random chains of new, set, move, append, edit, fix and archive with a fixed seed, in both versions, also several at the same time. Pass: every card stays readable, lint finds nothing that 0.5.0 does not, no lost write, no leftover lock or temporary file.
3. Write guard: a list of harmless and of writing commands of a subagent, through the hook itself, in both versions. Pass: no writing command passes that 0.5.0 refuses; no harmless one is refused that 0.5.0 passes, except the one decided on TRDD-F3A04NRW.
4. Group folders: every known path to one, for each tool and for reading and writing. Pass: all refused.
5. Live sessions of Claude Code with the candidate loaded, in a scratch project: a subagent that writes a report and tries to write in design, the tool hint, a handoff at compaction, with design as a plain folder and as a link. Pass: the behaviour of the README.
6. Upgrade: a home folder as 0.5.0 leaves it (index, registry, shims, switches), then the candidate. Pass: it goes on without an error and nothing is lost.

## Acceptance

- [ ] each of the six ran, and its result with the numbers is on this TRDD
- [ ] every fault found has a TRDD of its own, and those that a release may not have are fixed

## Notes

2026-12-28, on the release copy: 842 runs of commands, 43 differences from 0.5.0, all named in a TRDD of this release; 24 random chains and 66 calls at once without a lost write; every known path into a group folder refused; upgrade and downgrade clean; live sessions as the README says, but for the refused reports, which TRDD-F3A04NRW puts right. Found and fixed: TRDD-3ZKNXMK3, TRDD-190B3ZYL, TRDD-F3A04NRW. Found and left for later: TRDD-TJJO30DT, TRDD-ZOM7DYVB.

## Approval log

- 2026-12-27T23:31:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-28T00:25:22+0100 — column → dev. the simulations run since 2026-12-27 23:33. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
