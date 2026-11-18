---
trdd-id: NCEASESC
title: A memory page was hand-made outside the memgrep verbs on a brief of the main session and fails the lint
column: backburner
status: tasked
created: 2026-11-18T12:26:21+0100
updated: 2026-11-18T12:26:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:26:21+0100
---

# A memory page was hand-made outside the memgrep verbs on a brief of the main session and fails the lint

## Issue

Done by the main session on 2026-11-18. To keep the lesson of TRDD-QUU3UU8Y, the main session ordered a worker to create a page in the LOCAL memory folder of this project with `fastedit create` and to add a line to the index file `MEMORY.md` by hand. A ruling of the USER (2026-08-22, quoted by the hook that guards those pages) makes the memgrep verbs the only write path to such a page. The hook refuses the Edit tool; it did not see the worker's shell command, so the page was written. The main session met the ruling only when its own later Edit of that page was refused, and did not say so in its reply of that turn.

Result on disk: one page that `memgrep validate` accepts and `memgrep lint` rejects with four errors (no `ocd`, no `lmd`, no notes section, a description with too few phrases) and one warning (a one-sided link), plus one hand-added line in `MEMORY.md`. A first repair by a worker stopped at its second step (the page description had 8 phrases where 15 are the minimum) and changed nothing but a backup copy under `docs_dev/memory-retired/`.

Two more things seen on the way: a later `memgrep update-mem-topic` on the malformed page reported success, so a verb accepted a page no verb had made; and the worker of the first repair wrote one stray empty file under `/tmp` by a mistaken redirect and removed it.

## Task

1. Replace the hand-made page by one made with `memgrep new-mem-topic` and `new-mem-atom` under the same name (the hand-made one goes to memgrep's own trashcan through `delete-mem-topic`, which moves and never unlinks, by its help text read whole); validate and lint it.
2. Establish whether a line in `MEMORY.md` may be added by an agent or only by the tools, and put the answer where the briefs of this project take their rules from.
3. Add to the common rules for workers: a page in a memory folder is created and changed only with memgrep verbs, never with fastedit or a shell write.

## Acceptance

- [ ] The page passes `memgrep lint` with no ERROR line, shown by the saved output.
- [ ] The rule is in the common rules for workers.
- [ ] The question about `MEMORY.md` is answered, or is with the USER.

## Approval log

- 2026-11-18T12:26:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
