---
trdd-id: I22EFJHJ
title: seven canon pipeline files differ from the CPV canon and none is declared an intentional divergence
column: complete
status: archived
created: 2026-11-29T09:11:51+0100
updated: 2026-11-29T11:13:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T09:11:51+0100
implementation-commits: [9c22f0b, 041cf62, ee6c387]
---

# seven canon pipeline files differ from the CPV canon and none is declared an intentional divergence

## Issue
CPV --strict on 2026-11-29 at 35a4285 reports RC-PIPELINE-DRIFT-001 for scripts/publish.py, git-hooks/pre-push, .github/workflows/ci.yml, .github/workflows/release.yml, .github/workflows/notify-marketplace.yml, .mega-linter.yml and .ruff.toml. Some are deliberate (.ruff.toml carries a DELIBERATE DRIFT comment; publish.py is adapted to a Node plugin, TRDD-P3A58658). The warning names the way to keep a deliberate one: list it under cpv.pipeline.intentional_divergence in plugin.json.
Classes, 2026-11-29 (sonnet-worker diff against the rendered canon 5.32.1, 73 hunks; .ruff.toml, .mega-linter.yml and notify-marketplace.yml diffs read by the main session, pre-push checked with diff -w and sh -n): bring to canon .ruff.toml (comment only; its DELIBERATE DRIFT reason lapsed, canon 5.32.1 dropped the extend-include of pre-push, issue 272), .mega-linter.yml (comment wording only), git-hooks/pre-push (whitespace only), .github/workflows/notify-marketplace.yml (step name, key order and comments only). Declare as deliberate: .github/workflows/ci.yml (all 5 hunks add Node, npm ci, Claude Code and the bundles job; TRDD-P3A58658, TRDD-HDBB2NNO, TRDD-P0F9IGRW), .github/workflows/release.yml (its Node blocks; its 5 canon fixes are ported first), scripts/publish.py (Node adaptations; its canon fixes go to TRDD-72U6HB6I).
2026-11-29: two acceptance boxes, written by the main agent on 2026-11-29, are narrowed. Box 4 said "reports no RC-PIPELINE-DRIFT-001"; CPV still prints that id as INFO for a declared file (validate_plugin.py near line 8388), so the box now asks for no WARNING. Box 5 (the chmod of scripts/cpv_network_resilience.py) cannot be done before CPV#307 is fixed in another repo, so it moved to TRDD-WIUABHX2 and this card can close without it.
Correction 2026-11-29: commit 9c22f0b says UBS found 0 findings in the four canon files; UBS scanned one file (git-hooks/pre-push) and skipped .ruff.toml, .mega-linter.yml and notify-marketplace.yml. Commit 041cf62 records the same correction.
Done 2026-11-29: 9c22f0b brings .ruff.toml, .mega-linter.yml, git-hooks/pre-push (mode 100755 kept) and notify-marketplace.yml to canon byte for byte; CPV --strict afterwards gave WARNING 9 (was 13), drift left only on the three declared files. 041cf62 ports the five canon fixes into release.yml (enable-cache false twice, the validation report under RUNNER_TEMP in three places); a diff against the canon render leaves only its two Node blocks. ee6c387 declares scripts/publish.py, ci.yml and release.yml in cpv.pipeline.intentional_divergence; claude plugin validate passes (one warning: Claude Code ignores the unknown cpv field) and CPV --strict gives WARNING 6, no RC-PIPELINE-DRIFT-001 WARNING. No workflow and no hook was run.

## Acceptance
- [x] Each of the seven files is classed deliberate or not, with the reason written here.
- [x] Every deliberate file is listed under cpv.pipeline.intentional_divergence.
- [x] Every other file is brought to the canon.
- [x] A new CPV --strict run reports no RC-PIPELINE-DRIFT-001 WARNING (a declared file keeps an INFO note).
- (moved to TRDD-WIUABHX2): scripts/cpv_network_resilience.py mode 100644 with a shebang, waiting on Emasoft/claude-plugins-validation#307.

## Approval log

- 2026-11-29T09:11:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:57+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
- 2026-11-29T11:13:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. four files to canon, release.yml fixes ported, three files declared; CPV --strict shows no drift WARNING.
