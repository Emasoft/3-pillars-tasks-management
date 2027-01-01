---
trdd-id: 8A0PDOEK
title: on a host with the janitor's same-named rule files this plugin's rules never install
column: todo
status: tasked
created: 2026-11-29T10:45:08+0100
updated: 2026-12-26T22:12:49+0100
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
approval-datetime: 2026-11-29T10:45:08+0100
---

# on a host with the janitor's same-named rule files this plugin's rules never install

## Issue
Found 2026-11-29 while closing TRDD-SJFRWON0. decideRule (hooks/plugin-setup/logic.ts:888) refuses a same-named file in the user rules folder that has no 3-pillars-tasks-management marker, and leaves it untouched; the contract test added in increment 2 of TRDD-QOTJU5XU pins this. On this machine ~/.claude/rules holds the janitor's older copies of prrd-design-rules.md (5,862 chars), trdd-design-tasks.md (10,056) and universal-kanban.md (5,747); this repo ships 10,486, 13,566 and 5,705. So after the user-scope install this plugin's rules would be refused and agents would keep reading the older texts. TRDD-GPKCJ7PG still has R3 and R4 ticked, which describe a janitor gate and a retake of janitor copies that commit 29a7301 removed from scripts/install-rules.mjs; the setup mod has no janitor code (0 matches in hooks/plugin-setup).
2026-11-29, answer of the janitor session (janitor main at 47655a223): no objection to the takeover. Its rules_installer.py install_rules copies the janitor rules/*.md into ~/.claude/rules on every SessionStart, and should_install treats a destination with no janitor rule-stamp as unstamped and installs over it; install_references does the same into its DATA/rules-reference/. So while the janitor ships these three rules, its session starts would overwrite this plugin's copies. HOLD box 2 (the setup-mod replacement) until the janitor release after 3.11.0 stops shipping and installing the three rules and their three references; the janitor session will say when it is published and installed. No janitor code reads these files at run time; janitor comments cite ~/.claude/rules/<name>.md, which stays valid. Correction: commit 62444f4 holds the ruling above, but its message repeats the subject of e7fe28e, because a leftover message file was reused when fastedit create refused to overwrite it.

## Acceptance
- [x] Decide with the USER how a same-named rule file from another plugin is handled (keep refusing and tell the USER once, or another way), and record the decision here verbatim.
- [ ] Apply the decision, with a test.
- [x] TRDD-GPKCJ7PG states that its R3 and R4 describe the removed installer.
USER ruling 2026-11-29, verbatim: "clearly you need to replace the janitor rules. you are now the plugin that control the whole 3-pillars system. so you need to take the janitor rules you are missing (if there are rules you missed that the janitor added) and incorporate them into your rules, after verifying their validity and consistence with the rest. but discuss this with the janitor claude using sendmessage, not with me." Plan (main agent): merge every valid janitor-only clause into this plugin's three rules and references; the setup mod recognizes the ai-maestro-janitor installed-rule marker and replaces the janitor copy after a backup; the janitor stops shipping these files. Discussed with the janitor session by SendMessage on 2026-11-29.

## Approval log

- 2026-11-29T10:45:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T10:45:12+0100 — column → todo by main-agent@3-pillars-tasks-management. found while closing TRDD-SJFRWON0; standalone project, main agent approves.

## Notes

- 2026-11-29 ~22:20 (main agent): the janitor session answered that janitor 3.11.1 is NOT the handover release: it still ships and installs prrd-design-rules.md, trdd-design-tasks.md and universal-kanban.md and carries no relinquished list. No janitor release or card plans the handover yet; the janitor opens a card for it. Until the janitor names the version that ships it, its installer rewrites those three files at every SessionStart, so a replacement by our setup mod would be overwritten. Box 2 (the setup mod backs up and replaces janitor-marked files) stays on HOLD until that message.
- 2026-11-29 (main agent): the janitor tracks the handover as ai-maestro-janitor TRDD-ZDAKV12C ("Hand the three governance rules over to 3-pillars with a relinquished list"), in its backburner column. The janitor session will message the janitor version that ships it; box 2 stays on hold until then. The id is of another repository, so it is cited here and not put in blocked-by.
2026-12-26: the newest janitor in the plugin cache, 3.13.5, still ships prrd-design-rules.md, trdd-design-tasks.md and universal-kanban.md, and neither its scripts nor its changelog have the word relinquish. The hold stays.
