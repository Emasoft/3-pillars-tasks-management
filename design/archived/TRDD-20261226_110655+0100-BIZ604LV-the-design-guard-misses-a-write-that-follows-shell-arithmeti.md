---
trdd-id: BIZ604LV
title: the design guard misses a write that follows shell arithmetic
column: complete
status: archived
created: 2026-12-26T11:06:55+0100
updated: 2026-12-26T15:14:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T11:06:55+0100
implementation-commits: [c41b108f, 3a5246da, 9827e66d, c5574704]
---

# the design guard misses a write that follows shell arithmetic

The reader of shell commands in hooks/design-guard/logic.ts takes an operator inside an arithmetic expansion for the start of a here-document. The rest of the command then counts as text, and a write into a design folder after it is not seen. Found by the mods expert with a probe on 2026-12-26 and read in the code by the main agent. The exact spelling is in the report of the agent and not here. The guard keeps honest subagents from slips; it is no sandbox.

## Acceptance

- [x] a write into a design folder after an arithmetic expansion is refused, in every place the reader skips over a bracket, held by table rows that failed before
- [x] a here-document inside a command substitution is still read as text, and no command that is refused today passes

## Notes

- 2026-12-26: read whole by the main agent, and compared with bash: random harmless commands, each followed by one write into a throwaway design folder, run by bash 5.3. Of the writes that bash made, the old guard missed 402 of 1,358, the new one 101 of 8,995. What is left has one cause, a quote with escapes inside a bracket, and is being fixed. The new reader is slower on very long unclosed brackets (0.4 s at 10,000 characters); no command of the comparison took more than 3 ms.
- 2026-12-26, a correction: the comparison above used bash alone and printed only its shortest misses, so its one cause was not proven. Compared with zsh too, which runs the commands here: of 5,567 writes the old guard missed 1,863 and the new one 448, and it missed 47 of 6,000 texts that the old one saw. The second cause is a single quote inside a double-quoted expansion, which the two shells read differently. The guard has to see the writes of both readings. The release waits for it.
- 2026-12-26: done and read whole. Where bash and zsh read a text apart, both readings count; an unclosed quote or bracket, and a text that would cost too much to read, make the command unsure. Compared on 15 seeds of 2,000 by the builder and on 4 other seeds by the main agent (the last with the tool as it was before the builder widened it): 0 missed in bash and in zsh, and nothing that the old guard saw is lost. Random commands from a list of parts prove no completeness: what the list does not hold, such as zsh's repeat and =( ), was not compared.

## Approval log

- 2026-12-26T11:06:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T15:14:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built, read by the main agent, compared with bash and zsh. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
