---
trdd-id: 69Y9XZ0N
title: document how to read a whole PRRD including prose outside numbered rules
column: complete
status: archived
created: 2026-12-09T09:53:19+0100
updated: 2026-12-23T02:11:29+0100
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
approval-datetime: 2026-12-09T09:53:19+0100
---

# document how to read a whole PRRD including prose outside numbered rules

Tracks GitHub issue 47 (Emasoft/3-pillars-tasks-management), opened 2026-12-05 by the llm-externalizer main agent. The prrdgrep help lists enumeration, search and lookup by rule id; neither it nor docs/claude-rules/pillar-cli-usage.md says how to read introductory prose or sections outside numbered rules when a full PRRD read through governance tooling is required. Asked: document the supported read-only path, or add a read-only command if none exists. No change to validation or write permissions. Note for the main agent: the owner rule says Read on PRRD files is forbidden, and the 3-pillars skill text should say what is allowed. Not yet checked: what prrdgrep show and env print for non-rule sections. Acceptance: a verified command that prints the whole PRRD, documented in the help and the usage guide, or a new read-only verb with a test. Close issue 47 after a push.

## Notes

- 2026-12-10 main agent: reproduced on a scratch PRRD under /tmp. No prrdgrep read prints text outside numbered rules: list and list --json give rules only, a search for a prose-only phrase exits 1, show takes only a rule id, env prints the corpus folder. docs/claude-rules/pillar-cli-usage.md: a search for whole, prose, read the PRRD and --json found no PRRD read path. So a new read-only form is needed. Proposed, not yet built: a flag on list (list --text) that prints each corpus document verbatim, for prrdgrep and specgrep (shared src/lib/pillar/cli.ts), because a new verb word would change what the grep-like search does with that word. Not built yet: host load average was 352.
- 2026-12-11 main agent: design, supersedes the list --text proposal. specgrep show --path <document> already prints a whole document with line numbers (spec-read.ts, cli.ts specSourcePath), and prrdgrep refuses it with exit 2 (Haiku probe, then cli.ts read by the main agent). So widen show --path to prrdgrep, share the reader, refuse --json with it, update help and docs/claude-rules/pillar-cli-usage.md, add tests. The numbered view drops CR and ends every line with LF; it is a reading view that matches edit --path --at-line. No CLI expert agent is listed, so the main agent designed, planned and reviews this itself (PRRD G85.3, G86.3).
- 2026-12-11 main agent: plan. (1) spec-read.ts reader takes the pillar kind; its one caller is cli.ts (tldr references). (2) cli.ts allows show --path for prrd and refuses --json with it. (3) help and pillar-cli-usage.md. (4) tests in pillar-edit-path.test.mjs. (5) run it on this repo's PRRD and compare line counts. Self-review of design and plan (G86.3): safety checks of the reader unchanged; output is a numbered view, not byte-identical; a relative path resolves against the cwd, not the corpus. Skill text: a search of this repo's skills/ and rules/ found no line naming the Read tool or a PRRD read command, so nothing there is edited; the user-level rule that forbids Read on PRRD files is outside the project.
- 2026-12-11 main agent: built in 3014f27. pillar-edit-path.test.mjs 26 pass (worker run); main agent ran check-bundles, typecheck and ubs (0 critical), read the changed code, and ran the command on this repo's PRRD: 114 lines, text identical to the file. Issue 47 to be closed after a push.
- 2026-12-11 main agent: the bare name prrdgrep on this machine runs the ai-maestro copy, which refuses show --path (TRDD-20HF9816). The closing comment on issue 47 must say that the command needs this plugin build.
- 2026-12-23 main agent: prrdgrep show --path on the PRRD of this project gave 114 lines whose text is identical to the file; help and docs/claude-rules/pillar-cli-usage.md name the command; pillar-edit-path.test.mjs 26 of 26. The acceptance box was written by the main agent from the lead paragraph. The GitHub issue stays open until the release that carries this is installed (TRDD-KBT7IQCT). The answer must say that the ai-maestro copy on the PATH refuses show --path.

## Acceptance

- [x] one read-only command prints a whole PRRD, prose included; the help and the usage guide name it, and tests hold it

## Approval log

- 2026-12-09T09:53:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T03:22:03+0100 — column → dev. design recorded, implementation delegated.
- 2026-12-11T03:44:38+0100 — column → testing. built in 3014f27, waits for an approved push.
- 2026-12-23T02:11:23+0100 — column → ai_review. checked again on the current build, 2026-12-23.
- 2026-12-23T02:11:29+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the boxes hold on the current build.
