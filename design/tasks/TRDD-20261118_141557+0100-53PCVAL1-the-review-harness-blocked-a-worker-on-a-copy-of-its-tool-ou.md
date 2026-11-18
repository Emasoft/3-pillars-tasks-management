---
trdd-id: 53PCVAL1
title: The review harness blocked a worker on a copy of its tool output that was cut at 2000 characters
column: backburner
status: tasked
created: 2026-11-18T14:15:57+0100
updated: 2026-11-18T14:15:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T14:15:57+0100
---

# The review harness blocked a worker on a copy of its tool output that was cut at 2000 characters

## Issue

Seen by the main session on 2026-11-18, in the reviews the harness (the plugin agentlenspro-review-mod, another project) ran on its workers. A review of the worker of spec 92 said the worker's read of `docs_dev/worker-common-rules.md` "was cut at 2000 of 5021 chars, so it never saw rules 6 to 13". The main session then gave one worker the read as its only task and asked what it saw. The worker answered: last rule 16, last words "which you used and where the search started.", no cut marker. The harness BLOCKED that worker once with three findings that called this answer invented, quoting the tail of its own copy, "hea [... cut at 2000 of 5021 chars]". Checked by the main session against the file: it has 16 numbered rules, and the words the worker quoted are the end of its last line and occur once in the file. A worker that had seen only 2000 characters could not have quoted them. So the cut is in the copy the review reads, not in what the worker receives, and the three blocking findings were wrong. This conclusion rests on one worker and one run.

What it cost here: one extra dispatch (the worker that reported what it saw), doubt about every earlier worker run until the file was checked, and a worker that was made to answer a block it had to reject. In the same reviews several workers added text to a reply that was ordered to be exactly one line, because a blocked turn has to answer its findings somewhere.

Not established: whether the 2000 characters are a setting of that plugin; whether its report can say that its copy is bounded when it judges a claim about the tail of an output.

The plugin belongs to another project. Nothing was changed there and nothing was sent to its owner from here.

## Task

Put the observation before the USER, who decides whether it goes to the owner of that plugin. Until then: a review finding that rests on "the output was cut" is checked by the main session against the file before any worker is doubted.

## Acceptance

- [ ] The USER has the observation and the decision (route to the owner or not).

## Approval log

- 2026-11-18T14:15:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
