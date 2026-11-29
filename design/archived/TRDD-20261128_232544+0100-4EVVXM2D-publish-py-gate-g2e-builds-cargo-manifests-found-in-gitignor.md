---
trdd-id: 4EVVXM2D
title: publish.py gate G2e builds Cargo manifests found in gitignored dev folders
column: complete
status: archived
created: 2026-11-28T23:25:44+0100
updated: 2026-11-29T03:04:47+0100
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
approval-datetime: 2026-11-28T23:25:44+0100
implementation-commits: [f04d36e, 4c51e35, ca74e41]
---

# publish.py gate G2e builds Cargo manifests found in gitignored dev folders

## Task

publish.py --gate G2e finds compiled-component manifests with root.rglob (scripts/publish.py, _find_manifests in run_gate; the C/C++ check _tree_has has the same shape), which walks gitignored folders such as scripts_dev/, tests_dev/, reports_dev/ and .trashcan/. On 2026-11-28 the gate on 1bec4c8 exited 1: cargo clippy failed on scripts_dev/k01-yaml/Cargo.toml (clippy::manual_pattern_char_comparison in fm/src/lib.rs:38), a scratch crate that is not tracked and never reaches CI. CI checks out tracked files only, so the local gate blocked on code CI never sees.

Fix: keep only manifests that git tracks (git ls-files --recurse-submodules, so a checked-out submodule still counts), in _find_manifests and _tree_has. A WHY comment names this card. The same root.rglob shape comes from the CPV canonical publish.py, so the CPV session is told.

## Acceptance

- [x] G2e skips a Cargo.toml git does not track and keeps a tracked one (checked with the same expression in a scratch repo, because this repo tracks no manifest)
- [x] publish.py --gate passes on the main checkout with scripts_dev/k01-yaml present

## Approval log

- 2026-11-28T23:25:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T03:04:47+0100 — COMPLETE by main-agent@3-pillars-tasks-management. publish.py --gate passed on 4c51e35 with scripts_dev/k01-yaml present (G2e: no compiled component; G2f: 3 tracked scripts).

## Notes

- 2026-11-28: the gate re-run on f04d36e passed G2e and then blocked at G2f: shellcheck walked the same gitignored folders (every flagged file was under reports_dev/, scripts_dev/ or tests_dev/; none tracked). G2f now uses the same tracked set. The 3 tracked scripts (scripts/ensure-dev-binding.sh, find-node.sh, uninstall-rules.sh) pass shellcheck. Not exercised: the _tree_has C/C++ note and a submodule path under --recurse-submodules (this repo has neither).
