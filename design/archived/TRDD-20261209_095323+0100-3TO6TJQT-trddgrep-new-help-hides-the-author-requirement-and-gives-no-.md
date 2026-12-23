---
trdd-id: 3TO6TJQT
title: trddgrep new help hides the author requirement and gives no preflight for it
column: complete
status: archived
created: 2026-12-09T09:53:23+0100
updated: 2026-12-23T02:11:39+0100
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
approval-datetime: 2026-12-09T09:53:23+0100
---

# trddgrep new help hides the author requirement and gives no preflight for it

Tracks GitHub issue 46 (Emasoft/3-pillars-tasks-management), opened 2026-12-05 by the github_downloader main agent. Reported: with the AI Maestro harness installed and AID_AUTH unset, trddgrep new exits 2 when no author is given; passing the explicit project main-agent author works; the abbreviated help example does not show the conditional requirement. Proposals: (1) show the conditional author flag beside the new synopsis with a standalone example; (2) a read-only preflight or an extension of env that reports whether an explicit author is required and whether the corpus has a readable PRRD and project id; (3) stable machine-readable diagnostics that tell usage and authorship errors from tool failures. The fail-closed write must stay. Not yet reproduced by the main agent; this session ran new with only the assignee flag and it worked, so the requirement may depend on the harness. Acceptance: help and preflight verified with the harness installed and AID_AUTH unset; a missing author stays a refusal; neither writes a card. Close issue 46 after a push.

## Notes

- 2026-12-11 main agent: research (Haiku worker, then main agent read src/lib/trdd-identity.ts resolveCliIdentity and TRDD-F541RZWA). This plugin has no harness or AID_AUTH condition: without --author, new records main-agent@<PRRD project-id>, else main-agent@<corpus folder name>, and refuses only when neither gives a name. That is deliberate (TRDD-F541RZWA, owner order that the plugin is independent of ai-maestro). The refusal issue 46 describes is in the ai-maestro copy of trddgrep (its lib/trdd-identity.ts, read by the main agent); on this machine ~/.local/bin/trddgrep launches that copy (TRDD-20HF9816). Which binary the reporter ran is not confirmed.
- 2026-12-11 main agent: this supersedes the acceptance in the paragraph above, which assumes the harness refusal exists here. New acceptance: help says what new records when --author is omitted and when it refuses; trddgrep env prints the author new would record, or that --author is needed, and writes nothing; tests cover the default, the refusal with nothing written, env and help. The refusal stays as it is; no AID_AUTH or registry read is added.
- 2026-12-11 main agent: design and plan. (1) trddgrep.mjs case env prints one more line, new_author=<identity> (from PRRD project-id | from corpus folder name) or new_author=none (pass --author), computed with readProjectId, corpusProjectName and resolveCliIdentity, the same calls new makes. (2) Help under new gets the omitted --author rule. (3) New test file tests/new-author-preflight.test.mjs. Machine-readable diagnostics (proposal 3 of the issue) get their own card. Self-review (G86.3, no CLI expert listed): env stays read-only; the line is additive, so tests that compare env output must be checked.
- 2026-12-11 main agent: the folder-name fallback is not in v0.2.4 (git grep of the tag), so the released plugin also refuses without --author when the PRRD has no project-id; the issue 46 comment was edited to say so. env will also print the PRRD project-id or why there is none (second half of proposal 2).
- 2026-12-11 main agent: limits kept on purpose. The omitted --author rule is in the full help only; new --help prints the one-line usage, which already shows --author as optional, and help without a corpus prints a stub. env echoes up to 40 characters of an unparseable project-id value, because that is the reason readProjectId gives new as well, and the value is a project name from a tracked file.
- 2026-12-11 main agent: built in 1cce681. Test files run one at a time, all passing: new-author-preflight 6, index-location 24, index-location-gaps 27, positional-args 34, registry 14 (worker run); prrd-init 64, no-aimaestro-writes 4, janitor-contracts 9, bundle-no-aimaestro-stack 1, authority-help (main agent run). ubs 0 critical; check-bundles clean. Issue 46 stays open until the reporter says which binary ran and a push is approved.
- 2026-12-11 main agent: not covered, from reading the code only: new also exits 2 from a LOCAL start with no boundary (found.rule local-scope, boundary null, trddgrep.mjs about line 660). env does not check this, so it could name an author there if a design folder exists at that path.
- 2026-12-23 main agent: with AID_AUTH unset, env printed the author that new then recorded, and no card was written by env or help; new-author-preflight.test.mjs 6 of 6. The acceptance box is the one of 2026-12-11 on this card, not the first text of the issue. Machine-readable diagnostics, the third proposal of the issue, are not part of this card. The GitHub issue stays open until the release that carries this is installed (TRDD-KBT7IQCT). Found on the way: without Git the name is design, which has its own card.

## Acceptance

- [x] help says what new records without --author and when it refuses; env prints that author and writes nothing; tests hold the default, the refusal, env and help

## Approval log

- 2026-12-09T09:53:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T03:47:49+0100 — column → design. research started.
- 2026-12-11T04:16:49+0100 — column → dev. design recorded, implementation delegated.
- 2026-12-11T04:56:33+0100 — column → testing. built in 1cce681, waits for an approved push.
- 2026-12-23T02:11:35+0100 — column → ai_review. checked again on the current build, 2026-12-23.
- 2026-12-23T02:11:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the boxes hold on the current build.
