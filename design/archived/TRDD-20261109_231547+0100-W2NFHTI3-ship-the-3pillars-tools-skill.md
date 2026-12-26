---
trdd-id: W2NFHTI3
title: Ship the 3pillars-tools skill
column: complete
status: archived
created: 2026-11-09T23:15:47+0100
updated: 2026-12-26T17:00:04+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:47+0100
labels: [3pillars-tools]
---

# Ship the 3pillars-tools skill

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K141.
Template: T-DOCS (plan rev 3, section 8)
Order (plan section 10): after K140.
## Done when
- [x] skills/3pillars-tools/SKILL.md (at most 150 lines) holds a table from question to tool to command, the 5 most common recipes and the pitfalls; a probe session picks the right tool
## Steps
- (1) Read the plugin skill reference (mods-doc-skills-reference) for frontmatter and size rules.
  Gate: the rules are quoted on the card.
- (2) Write SKILL.md. Pitfalls covered: `--design-dir` against the cwd corpus, PATH shadowing, the read-only kanbangrep against the writing trddgrep, and passing bodies by file.
  Gate: CPV validation of the plugin passes.
- (3) Run a probe session with only this plugin loaded and 10 questions, such as "which cards are in dev in every project".
  Gate: the right tool is used for 10 of 10.

## Notes

- 2026-12-26: the skill is called trdd-prrd-spec-commands, not 3pillars-tools: the strict validator counts a name with the word tools as vague, and the new name says what is asked for.
2026-12-26, the probe: a Haiku session with this plugin and no skill of another one, in a small project, got ten requests in other words than the skill uses and named one command for each. It opened the skill by itself and chose the right tool ten times of ten, a second run too. Each command was then run: eight in that project, the two with --all on this machine's own projects, because a project in a temporary folder is never listed. The skill has 77 lines.

## Approval log

- 2026-11-09T23:15:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T17:00:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the probe chose the right tool ten times of ten. Skipped verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
