---
trdd-id: T4YFBOCN
title: move refuses to leave design or plan without a recorded author and a different expert reviewer
column: backburner
status: tasked
created: 2026-12-07T14:09:21+0100
updated: 2026-12-07T14:53:19+0100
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
approval-datetime: 2026-12-07T14:09:21+0100
---

# move refuses to leave design or plan without a recorded author and a different expert reviewer

Derived from TRDD-I6XT3XZG (owner order 2026-12-07, verbatim there). Gate in advanceColumn: leaving design and leaving plan need author and reviewer fields, reviewer not the author. Open: which fields, how the tool learns who really wrote and reviewed (the design-guard mod sees spawns), and whether plan review is a gate condition or a new column (the 22-column vocabulary is ratified).

## Owner orders

- 2026-12-07 (verbatim; line breaks shown as /): "i suggest to add directly in the TRDD metadata a checklist for the design and for the plan column. those 2 checklists should be part of the metadata, so you get: column = design (or any column) / design-preliminary-research-step = done/pending / design-expert-agent-assignement = done/pending / plan-preliminary-research-step = done/pending / plan-expert-agent-assignement = done/pending / When the task is in the design or plan columns, the trddgrep should prevent the task to be changed/promoted to the next column if both of those checkpoints are not 'done'."
- Main agent: this replaces the author/reviewer-field idea as the gate's shape. Open for the expert design: field spelling (owner wrote assignement), whether set may flip a field to done unchecked or the mod sets it from observed spawns (Y8BCGQ9K), and how the review of G86 fits (a third pair of fields or part of the assignment step).
- 2026-12-07 (verbatim): "yes, correct my spelling. also use the correct metadata syntax." Field names, in the grep-first frontmatter syntax (one field per line, bare kebab-case enum values): design-preliminary-research-step: pending, design-expert-agent-assignment: pending, plan-preliminary-research-step: pending, plan-expert-agent-assignment: pending. Values: pending or done.
- 2026-12-07 owner: "you must of course be able to check if a TRDD have a checkpoint done. For example, tell me what exact command you can type with trddgrep to determine if a given TRDD has the plan-preliminary-research done?" Today only show <id> --json plus a JSON filter answers it, and its exit code cannot tell done from pending. Added to the design brief: trddgrep get <id> <field> (exit 0 only when done) and a --where <field>=<value> listing filter.
- 2026-12-07: the get/--where requirement is superseded in scope by TRDD-1SFO8LJL (SQL-like queries over card fields); the checklist fields must be queryable there.
## Approval log

- 2026-12-07T14:09:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
