---
trdd-id: VFKJ4D8W
title: publish the release after 0.5.0
column: todo
status: tasked
created: 2027-01-01T21:14:50+0100
updated: 2027-01-02T05:28:19+0100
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
approval-datetime: 2027-01-01T21:14:50+0100
depends-on: []
blocked-by: []
---

# publish the release after 0.5.0

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2027-01-01

Work stopped on 2027-01-01, when the project moved to another machine. The USER, verbatim: "if you still have pending issues write a TRDD, open a PR or an issue, but then give me the ok to close this instance and delete this folder."

- The sources, tests, documents and TRDDs of the release are on the branch `release/after-0.5.0`, in a pull request to `main`. Nothing of it is published: `main` is 0.5.0. The branch `development` holds this release and, on top of it, the later work and the working papers that open TRDDs name. Older states were dropped on purpose.
- The bundles `bin/lib/*.mjs` on the branch are still those of 0.5.0. NEXT ACTION: step 1.
- 2027-01-02: the old project folder is no longer needed. Two private drafts under Security, Advisories hold what must not be public: GHSA-qv37-wgjj-vc89 (the nine gaps of TRDD-ZOM7DYVB) and GHSA-rgpv-cfrv-gxcf (two reports for TRDD-SIADVR8L). The parity script of TRDD-16ARL81Y is scripts_dev/n5lfrs19-parity.sh on the branch development.
- 2027-01-02: the detailed history since 2026-11-29 is merged into development. Its commits have new numbers; docs_dev/commit-numbers-20270102.txt gives the new number for each old one that a TRDD names.

## Why

The release closes the GitHub issues 74, 76, 77 and 78, mends the write guard, closes several paths into the folder of an agent group, and takes js-yaml 3.15.3 into the bundles for CVE-2026-162278. Until it is published, no user has any of it.

## Steps

1. In a fresh clone, on `release/after-0.5.0`: `npm ci --ignore-scripts`, then `npm run build`. Commit the changed files of `bin/lib`. On the old machine this commit never came about: a hook of that machine ran the bug scanner on all five bundles, and its JavaScript part did not end within 3,300 seconds. The hook in `git-hooks` of this repository passed the four smaller bundles; `trddgrep.mjs` was not tried with it. Never skip a hook for it: if the scanner does not end, mend that first.
2. Run the gates on exactly this content: the strict validator at the version that `scripts/publish.py` names, the lint, the preflight of CI, `check:bundles`, both type checks, and the full suites. What ran before the move: validator, lint and preflight on the release content without the two documents of the last commit; the full Node suite (1,936 tests) on an earlier state, before the last corrections of the write guard. The full suite of the mods and the Python suite never ran on this release.
3. Repeat the live sessions of TRDD-PA2DC9T1, point 5. They found refused reports; the repair (TRDD-F3A04NRW) has tests, but no live session has run since.
4. Merge the pull request. PR 75 is its first commit, so close that one with it.
5. Publish: `PLUGIN_TEST_SUITE_TIMEOUT=7200 THREEP_TEST_FILES=13 uv run python scripts/publish.py --minor`. Install the new version and look at one session with it.
6. Answer and close the issues 74, 76, 77 and 78, each with the version that holds the repair. Correct the earlier answer on issue 21, which stays open (TRDD-BKF4CA49). Drafts of the answers are on the branch `development`, folder `reports_dev/release-060`.
7. Complete and archive the TRDDs in `testing` that wait for this release, after a look at the boxes of each.

## Known faults of this release

- The titles of two commits on the branch say more than is true. The write guard does not refuse every script that writes a TRDD, and the check of a group folder does not cover every path. What is missing is in the README and in `docs/trddgrep-contract-notes-for-consumers.md`, and on TRDD-ZOM7DYVB and TRDD-69AUVOPW. Use the text of the README in the release notes, not the titles.
- Writing a script and running it in one command is now refused to a subagent in `design/`. This is meant so (TRDD-F3A04NRW).

## After the release

TRDD-TJJO30DT (a write to a document that is a link; its code is on the branch `development`), TRDD-ZOM7DYVB, TRDD-69AUVOPW, TRDD-SLKVU655, TRDD-APENMDCM, TRDD-WYTB5TM5 (the converter, unfinished, on the branch `development`), and TRDD-BKF4CA49 (the guarantor contract: no code before the audit passes). TRDD-9HD4MKSC waits for answers of the USER.

## Acceptance

- [ ] the bundles of the branch are built from its sources and committed through the hooks, none skipped
- [ ] validator, lint, preflight, type checks and the three full suites pass on the content that is published
- [ ] the live sessions of TRDD-PA2DC9T1 are repeated and agree with the README
- [ ] the version is published and installed, and one session with it was looked at
- [ ] the issues 74, 76, 77 and 78 are answered and closed, and the answer on 21 is corrected
- [ ] the TRDDs in testing that waited for this release are complete and archived

## Approval log

- 2027-01-01T21:14:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2027-01-01T21:14:50+0100 — created in column blocked by main-agent@3-pillars-tasks-management, skipping the entry columns. the work is prepared and only the steps of the release are left.
- 2027-01-01T21:18:46+0100 — column → todo. the named cards wait for this release themselves, so they are no blockers. Took TRDD-PA2DC9T1, TRDD-F3A04NRW out of depends-on (--clear-blocker).
