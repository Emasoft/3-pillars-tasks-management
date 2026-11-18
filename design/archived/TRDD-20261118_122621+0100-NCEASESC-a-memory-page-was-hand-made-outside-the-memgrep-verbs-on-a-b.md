---
trdd-id: NCEASESC
title: A memory page was hand-made outside the memgrep verbs on a brief of the main session and fails the lint
column: complete
status: archived
created: 2026-11-18T12:26:21+0100
updated: 2026-11-18T12:45:50+0100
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
TASK 1 DONE on 2026-11-18, in two runs of prepared scripts, every write by a memgrep verb; the two logs of these runs were read whole by the main session (`reports_dev/cheap-worker/memory-grep-note2.log`, `memory-grep-note3.log`; the log of the first repair, the one that stopped, is `reports_dev/lean-worker/memory-grep-note.log` and was read whole before). Run 1: the backup compared equal, `delete-mem-topic --force` moved the hand-made page into the trashcan folder of the memory folder (the log prints the restore command), `new-mem-topic` wrote the page under the same name with 16 description phrases, and `new-mem-atom` refused a `--desc` of 208 characters (the cap is 200). Run 2: `new-mem-atom` with a `--desc` of 192 characters wrote one atom; `memgrep validate` printed NONE (exit 0); `memgrep lint` printed "1 finding(s), none at or above ERROR" (exit 0). The one finding is INFO `atom-oversized`: the atom body has 1778 characters where 1500 is the budget; it was written anyway, by the tool's own warning, and is left to be split. A recall by the symptom "grep -r returns 0 hits although the text is there" returns the page and the atom (run by the main session, exit 0). The line in `MEMORY.md` that was added by hand still points at the page, since the name is the same; tasks 2 and 3 are open. Seen on the way: the page name still says "skips gitignored folders", which is narrower than what the atom states (ignore files at or below the search root are applied); the name was kept so that the index line stays valid.
CHECKED after the rebuild, by commands of the main session on 2026-11-18: the description of the new page has 16 phrases (counted by splitting on the separator); the hand-made page is in the trashcan folder as one file of 1972 bytes that compares equal to the backup copy under `docs_dev/memory-retired/`; two recalls worded differently from the description find the page ("search found nothing in an ignored folder" puts it first; "ripgrep says no matches but the file has the word" puts it second, below the page about issues and TRDDs, which has nothing to do with the question). The first recall reported before these used the opening phrase of the description itself and showed only that the index works.
TASKS 2 AND 3 DONE on 2026-11-18. Task 3: rule 15 of `docs_dev/worker-common-rules.md` (the file every worker brief of this project orders its worker to read first; gitignored) now says that a page in a memory folder is created and changed only with memgrep verbs, that rule 4 (fastedit) does not reach into those folders, and that a worker whose prompt orders a hand-made page reports the conflict instead of writing it. Task 2, answered from the instructions this session runs under, not by a trial: the memory directive of the harness itself orders the agent to add a one-line pointer in `MEMORY.md` after writing a memory file, and the janitor's recall rule says the two systems coexist and that the janitor keeps one line of that file; so a line in `MEMORY.md` may be added by an agent, and the line added on 2026-11-18 stands. Not tried: whether the hook that guards the pages also refuses a tool edit of `MEMORY.md`. LEFT as it is: the atom is 278 characters over its size budget (INFO, not an error), which the split chore of the memory tools is meant to handle; and the verb `update-mem-topic` accepted a page that no verb had made, which belongs to the memory tools of another project and is noted here only.

## Task

1. Replace the hand-made page by one made with `memgrep new-mem-topic` and `new-mem-atom` under the same name (the hand-made one goes to memgrep's own trashcan through `delete-mem-topic`, which moves and never unlinks, by its help text read whole); validate and lint it.
2. Establish whether a line in `MEMORY.md` may be added by an agent or only by the tools, and put the answer where the briefs of this project take their rules from.
3. Add to the common rules for workers: a page in a memory folder is created and changed only with memgrep verbs, never with fastedit or a shell write.

## Acceptance

- [x] The page passes `memgrep lint` with no ERROR line, shown by the saved output.
- [x] The rule is in the common rules for workers.
- [x] The question about `MEMORY.md` is answered, or is with the USER.

## Approval log

- 2026-11-18T12:26:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T12:45:50+0100 — COMPLETE by main-agent@3-pillars-tasks-management. All three tasks are done and recorded on this TRDD on 2026-11-18: the page was rebuilt with memgrep verbs and passes lint with no error, the rule is in the common rules for workers, and the question about MEMORY.md is answered from the session's own instructions. No release step (a memory page and a gitignored rules file)..
