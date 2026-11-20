---
trdd-id: RJS52J9V
title: the shipped PRRD texts define golden by the provenance of the USER and silver as agent-derived safeguards
column: human_review
status: tasked
created: 2026-11-20T01:39:26+0100
updated: 2026-11-20T03:08:49+0100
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
approval-datetime: 2026-11-20T01:39:26+0100
implementation-commits: [5f5810b, 36487d1, 32bb763, 39ded6f]
---

# the shipped PRRD texts define golden by the provenance of the USER and silver as agent-derived safeguards

## USER statement (2026-11-20, verbatim)

it is true that golden rules are user only. but the user can ask the main agent to add a golden rule for him. or use the mod requirements-drafts to add/update/remove golden rules via a subagent and a classifier model. the important thing is that the provenance of the golden rule is the user. silver rules instead are not from the user, but are rules added autonomously by the agent to augment and add derived rules that are not mentioned by the user but are implicit or needed to ensure the correct golden rules implementation and working, and that ensure that the system is always in a valid state even after the golden rule is implemented. silver rules are like supporting bridges and safeguards/safenets necessary for the golden rule to be actually feasible without introducing issues. The requirements-drafts mod, everytime a golden rule is added, should launch a subagent to examine all rules and find out holes and potential issues that the golden rule may introduce and write silver rules to make the golden rule work without breaking the whole application or library. identify all potential issues deriving from the introduction of the new golden rule and create the appropriate silver rules to mend the holes of the golden rule and adapt the project to work and prevent it to end in an invalid state.

## Task
Make the texts this plugin ships say what the statement says.
- Golden: the provenance is the USER. Three paths: the USER adds the rule; the USER asks the main agent to add it (`prrdgrep add golden --user`); the requirements-drafts mod adds, updates or removes it from a saved draft through a subagent and a classifier model.
- Silver: rules the agent adds on its own. They are derived rules the USER did not state that a golden rule needs to work, and safeguards that keep the project in a valid state after a golden rule is implemented.
Texts: rules/prrd-design-rules.md, rules/references/prrd-design-rules-full.md, the README, prrdgrep help, and the golden refusal of `prrdgrep add` (its wording is on TRDD-MMWHLVN5).
The statement also answers the open question whether PRRD G14.1 (golden rules are made through the requirements-draft mod) forbids the direct `add golden --user` path: it does not, when the USER asked for the rule.
Then digest the statement into this project PRRD as golden rules (`prrdgrep add golden --user`), each checked against the existing rules for a duplicate first; G14.1 may need a new version that names all three paths.

## Acceptance
- [x] The rules text, its full reference, the README and prrdgrep help define golden by the provenance of the USER (three paths) and silver as agent-derived supporting rules and safeguards.
- [x] The golden refusal of prrdgrep add says an agent adds a golden rule with --user only when the USER asked for it, and that a rule it derives itself is silver.
- [ ] The rules of the statement are in this project PRRD as golden rules, none a duplicate of an existing rule, and prrdgrep lint is clean.
- [x] rules/prrd-design-rules.md and its full reference say that silver rules are to golden rules what derived TRDDs are to TRDDs (USER, 2026-11-20): a golden rule states what the USER requires, and its silver rules carry what that requirement implies, the way a TRDD states a task and its derived TRDDs carry the prerequisites (npt) and the effects (eht) that task needs.

## Approval log

- 2026-11-20T01:39:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T01:39:49+0100 — column → todo by main-agent@3-pillars-tasks-management. USER statement of 2026-11-20 quoted on the card; the texts can change now.
- 2026-11-20T02:06:59+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. the texts to change were located by a grep over rules, the full reference and the README, every hit read (worker report reports_dev/sonnet-worker/rjs52j9v).
- 2026-11-20T02:06:59+0100 — column → plan by main-agent@3-pillars-tasks-management. plan is the brief docs_dev/briefs/RJS52J9V-1.md, three increments: rules texts, CLI texts, PRRD golden rules.
- 2026-11-20T02:07:00+0100 — column → dispatch by main-agent@3-pillars-tasks-management. increment 1 to a sonnet-worker in the main tree, no git writes.
- 2026-11-20T02:07:00+0100 — column → dev by main-agent@3-pillars-tasks-management. increment 1 committed 36487d1; the golden add refusal is in 5f5810b; increments 2 and 3 follow.
- 2026-11-20T03:08:49+0100 — column → human_review by main-agent@3-pillars-tasks-management. increment 3 (PRRD golden rules) waits on USER decisions listed in Notes; increments 1 and 2 are committed (36487d1, 32bb763, 39ded6f).

## USER statement (2026-11-20, second message, verbatim)

in a sense, for requirements silver rules are to golden rules what derived TRDDs are to TRDDs for tasks. make sure to clarify this in the rules.

## Notes

2026-11-20 main agent: (1) two clauses of the drafted rule text are derived by the main agent, not words of the USER: a silver rule cites the golden rule it supports; a conflict between two golden rules is not closed by a silver rule, the agent asks the USER. (2) The drafts-mod path is written conditionally (in a project where the requirements-drafts mod converts drafts), because the converter TRDD-WYTB5TM5 is not built and the shipped text states what holds. (3) PRRD G14.1 reads: Golden rules are made through the requirements-draft mod. Whether it gets a new version naming the three paths is a golden change: asked of the USER, not decided here.
2026-11-20 main agent, CORRECTION: the column moves from todo to dev were made after increment 1 was written, not before. Increment 1 is 36487d1 (rules text, full reference, README; the derived-TRDD paragraph sits after the example fence in the full reference, because that section is inside a markdown example). Box 2 is met by 5f5810b (TRDD-MMWHLVN5): the add refusal says golden rules come from the USER, --user if the USER asked, a rule you derive is silver. Box 4 is met by 36487d1. Box 1 still needs prrdgrep help (increment 2), together with the edit, promote and demote refusals, which still say an agent files a proposal instead (src/lib/pillar/edit-guard.ts, the tier flip in src/lib/pillar/cli.ts). The harness quote stays with a clause that what the harness tool accepts is its own rule. Checked: rules-text 10/10, installer 26/26.
2026-11-20 main agent: increment 2 is 32bb763 (edit, promote and demote refusals and help say golden rules come from the USER: --user if you are the USER or the USER asked; otherwise ask the USER). 39ded6f adds to the prrdgrep help the third golden path (the requirements-drafts mod, conditional: the converter TRDD-WYTB5TM5 is not built) and what silver rules are, rewords the --user comment in cli.ts, and puts the two example tier headings of the full reference back to the canonical PRRD_TIER_HEADING text that 36487d1 had changed (edit-guard matches a tier heading only by exact text). Box 1 is met by 36487d1 plus these two commits. The canonical golden heading still says immutable to any agent: TRDD-IAS6HK53. Checked alone by the main session: rjs52j9v-texts 5/5, prrd-add-edit 54/54, prrd-meta-block 131/131, prrdgrep-golden-guard 8/8, prrd-promote-demote 16/16, mmwhlvn5-texts 8/8, rules-text 10/10, installer 26/26; typecheck and check:dist 0. Harness review accepted: G14 stays a question for the USER; increment 3 adds the new golden rules and two silver safeguards and does not edit G14.
2026-11-20 main agent: increment 3 NOT written; it waits on the USER. Round-2 rule-check (each candidate against the 65 rules plus the other nine candidates, one llm-ext classify rule-check call each, request shape not verified) gave verdicts that do not fit the texts: G69 duplicate of G71 at 0.72 and G73 duplicate of G66 at 0.67 (different subjects), G66 updated_version of S65 at 0.64. They cannot gate a write. Open for the USER: (1) whether the 2026-11-19 order on TRDD-N1WOZXB3, verbatim: And you forgot to convert my requirements into prrd.md rules. covers statements dated 2026-11-20 (the agent reading, not decided); (2) c4 (silver rules do not come from the USER) contradicts S63-S65, written as silver from USER orders (TRDD-H5DXW3EL); (3) G14 and c2/c3, though the shipped help already says an agent the USER asked may pass --user; (4) whether rules added by hand need the pairwise checks of G39/G40. Box 1 caveat: the canonical golden heading still says immutable to any agent (TRDD-IAS6HK53).
