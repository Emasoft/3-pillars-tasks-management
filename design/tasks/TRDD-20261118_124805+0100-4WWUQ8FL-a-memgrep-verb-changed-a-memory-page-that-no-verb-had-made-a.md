---
trdd-id: 4WWUQ8FL
title: A memgrep verb changed a memory page that no verb had made and reported success
column: backburner
status: tasked
created: 2026-11-18T12:48:05+0100
updated: 2026-11-18T12:48:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:48:05+0100
---

# A memgrep verb changed a memory page that no verb had made and reported success

## Issue

Seen by the main session on 2026-11-18 while working TRDD-NCEASESC. A page in the LOCAL memory folder had been written by hand: it had no `ocd`, no `lmd`, no notes section and a description with too few phrases, and `memgrep lint` rejected it with four errors. `memgrep update-mem-topic --page <page> --old-file <f1> --new-file <f2>` on that page inserted the new paragraph and reported success. So the write gate of that verb does not require the page to be well-formed, and a malformed page can go on being edited by the tools without anyone being told. `memgrep validate` also accepted the same page (it printed no finding) while `memgrep lint` rejected it.

The tool belongs to another project (the memory tools of the janitor plugin), not to this repository. This TRDD holds the observation; what is done with it there is not this session's to decide.

## Task

1. Reproduce on a scratch memory folder under `tests_dev/` (a hand-made page without the required frontmatter, then `update-mem-topic`), and save the commands and outputs.
2. Put the reproduction before the USER, who decides whether it goes to the owner of the memory tools and how.

## Acceptance

- [ ] The behaviour is reproduced on a scratch folder, with saved output, or shown not to reproduce.
- [ ] The USER has the reproduction and the route question.

## Approval log

- 2026-11-18T12:48:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
