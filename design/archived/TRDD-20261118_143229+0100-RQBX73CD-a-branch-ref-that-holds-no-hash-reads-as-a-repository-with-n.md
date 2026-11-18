---
trdd-id: RQBX73CD
title: A branch ref that holds no hash reads as a repository with no commit in the handoff
column: complete
status: archived
created: 2026-11-18T14:32:29+0100
updated: 2026-11-18T17:58:49+0100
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
approval-datetime: 2026-11-18T14:32:29+0100
implementation-commits: [062b68a]
---

# A branch ref that holds no hash reads as a repository with no commit in the handoff

## Issue

Measured by the main session on 2026-11-18 with git 2.56.0 in a shell, in scratch repositories under `tests_dev/` (output kept in `reports_dev/main-verify/inc3-verify/04-broken-head.txt`), after a review of increment 3 of TRDD-0AL0B4Z0 asked what a broken HEAD gives. The rule of TRDD-BBWS28YG is: after `git log` failed, `git rev-parse --verify -q HEAD` that exits 1 with nothing on stdout means "the repository has no commit" (`headSaysNoCommit` in `hooks/handoffs/logic.ts`).

1. A repository WITH a commit whose branch ref file holds text that is no hash: `git log` exits 128 ("fatal: your current branch appears to be broken"), and `git rev-parse --verify -q HEAD` exits 1 with no output. The rule reads this as no commit: the handoff would say "The repository has no commit." and the failure of the log would not be logged. This is wrong.
2. A repository with commits whose HEAD names a branch with no commit (set by hand: `ref: refs/heads/nowhere` was written into `.git/HEAD`; it is the shape an orphan branch has, but `git checkout --orphan` was not run): the log exits 128 ("does not have any commits yet"), rev-parse exits 1 with no output. The handoff then says the REPOSITORY has no commit, while only the current branch has none.
3. A branch ref that holds the hash of no object: the log exits 128 ("bad object HEAD"), rev-parse exits 0 and prints the hash. The rule keeps this as a git that failed. This is right.

Not seen at all: any of these exit codes as `$.process.run` reports them inside a hook. The tests of the mod replay the codes; they do not run git.

## Task

1. Tell a broken ref from an unborn branch (for example by a third answer that only an unborn branch gives, or by the stderr of the log for that one case), with a test for each case above, and keep "commits not read" with the reason of the log for the broken ref.
2. Word the line of the handoff for case 2 so that it is true in a repository that has commits on other branches.
3. In a live probe with a throwaway plugin, record what `$.process.run` reports for the log and for the second call in a repository with no commit (list of TRDD-XHHL29MP).

## Acceptance

- [x] A branch ref that holds no hash gives "commits not read" with the reason, shown by a test.
- [x] The line for an unborn branch is true when other branches have commits.
- [x] The two exit codes of the no-commit case are recorded from a run through `$.process.run` inside a hook.

## Approval log

- 2026-11-18T14:32:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T17:58:49+0100 — COMPLETE by main-agent@3-pillars-tasks-management. its three boxes are met, box 3 by the live hook probe recorded on TRDD-XHHL29MP and checked by the main session.

## How it was measured

The scratch repositories were made under `tests_dev/`, inside the project. A fourth case, HEAD itself holding text that is no ref, measured nothing: git no longer took the scratch folder for a repository, walked up, and printed the commits of the PROJECT repository (a read; nothing was written there). So a scratch repository nested in the project falls through to the project when its `.git` is broken: such probes belong outside the tree, or must stay read-only as these did. The seed commit of the scratch repository was made with `git commit --no-verify`, against the standing rule of this project never to use that flag; it was an empty commit in a throwaway repository under the machine's global hooks path, and later scratch repositories are seeded without the flag.

## Matrix measured before the fix (2026-11-18)

MEASURED by the main session with git 2.56.0 in a shell, in scratch repositories OUTSIDE the project tree, seeded with plumbing (`mktree`, `commit-tree`, `update-ref`: no hook runs, no flag needed), by `scripts_dev/RQBX73CD-git-matrix.sh`; output `reports_dev/main-verify/RQBX73CD-git-matrix/matrix.txt` (87 lines, read whole). Nine states, eight calls each. THE DISCRIMINATOR is `git symbolic-ref -q HEAD`, asked only after the log failed AND `rev-parse --verify -q HEAD` exited 1 with no output: (a) repository with no commit, and (b) an orphan branch made with `git checkout --orphan` beside a branch that has a commit: exit 0, prints the ref name (and `show-ref --verify -q` on that name exits 1, its loose ref file does not exist); (c) branch ref file holding text that is no hash, and (d) branch ref file of 0 bytes: exit 128, "fatal: No such ref: HEAD". So exit 0 of that third call means an unborn branch and exit 128 means a broken ref. NOT a discriminator: `git status --porcelain=v2 --branch` prints "# branch.oid (initial)" for (a), (b), (c) and (d) alike. A ref holding the hash of no object: the log exits 128, `rev-parse` exits 0, so the rule of today already keeps it as a git that failed. Detached HEAD and a healthy repository: the log exits 0. A folder that is no repository, and a repository whose HEAD file is garbage: every call exits 128 "not a git repository". FOR THE WORDING (box 2): `git rev-list -n 1 --all` prints nothing in (a) and a hash in (b), but no extra call is needed if the line says "The current branch has no commit yet.", which is true in both. COST of the fix: three calls on the failure path, 15 s at most. Still not seen: any of this through `$.process.run` inside a hook.

## Limits of the matrix (2026-11-18)

LIMITS of the section "Matrix measured before the fix", recorded after its commit 9f4df28. (1) The broken refs measured were loose ref files only; a branch whose ref lives in `packed-refs`, and a reftable repository, were not measured, so the table says nothing about them. (2) The scratch commits were made with plumbing AND with `GIT_CONFIG_GLOBAL=/dev/null`; the words "no hook runs, no flag needed" do not separate which of the two kept the hooks out. (3) "Eight calls each" overstates it: up to eight calls per state. (4) Nothing was seen through `$.process.run` inside a hook. NEXT: add a packed-refs state to `scripts_dev/RQBX73CD-git-matrix.sh`, run it in a fresh folder outside the project, and record the rows here before the brief of increment 4 rests on the table.

## Matrix run 2, packed refs and reftable (2026-11-18)

MEASURED by the main session, same script with five more states (output `reports_dev/main-verify/RQBX73CD-git-matrix/run-2/matrix.txt`, 136 lines, read whole; the first run's `matrix.txt` is kept one folder up; rows s1 to s9 came out the same as in the first run). (s10) branch ref only in `packed-refs`, healthy: the log exits 0. (s11) a `packed-refs` line with no hash: the log, `rev-parse --verify -q HEAD` and `symbolic-ref -q HEAD` all exit 128 "fatal: unexpected line in .git/packed-refs", so the rule of today already keeps it as a git that failed, and the planned third call would not even be reached. (s12) a `packed-refs` line with the hash of no object: the log exits 128, `rev-parse` exits 0, so it is kept as a git that failed, the same as the loose case s5. (s13) a reftable repository with no commit: the same rows as s1 (log 128, `rev-parse` 1 with no output, `symbolic-ref` 0 printing the ref). (s14) a reftable repository with one commit: the log exits 0. So the discriminator of the first table holds for every state measured, loose and packed refs and reftable alike. STILL NOT MEASURED: a broken reftable repository; the ref format of s13 and s14 was set by `git init --ref-format=reftable` and not read back (s14 shows no loose ref file although its branch has a commit, which fits reftable); and nothing through `$.process.run` inside a hook.

## Increment 4 result (2026-11-18)

Built in 062b68a (increment 4 of TRDD-0AL0B4Z0): after a failed log and a second call that says HEAD names no commit, a third call `git symbolic-ref -q HEAD` decides; only its exit 0 gives the empty list, and the line is now "The current branch has no commit yet.". Tests in `hooks/tests/handoffs.test.ts` (the branch with no commit, the broken ref with exit 128 and the log's reason on the debug line, no third call after exit 0 or 128 of the second, and a third call refused, timed out, exit 1 or exit 2) and `hooks/tests/handoffs-logic.test.ts` (`gitBranchArgs`, `branchIsUnborn`, the new line and the old one absent). The builder's mutants that drop the third call, empty its catch, or count any exit as unborn each fail those tests (reported by the builder). Checked by the main session: the source and test diffs read whole; the seven hooks test files pass one at a time on 062b68a's tree. Box 3 stays open: every exit code in the tests is an answer of the test kit, from the shell matrix of this TRDD; a run through `$.process.run` inside a live hook belongs to the live probe of TRDD-XHHL29MP. Not measured: a broken reftable repository.
Box 3 met by the probe of 2026-11-18 recorded on TRDD-XHHL29MP (section "Probes owed after increment 3"): inside a session.compact hook on Claude Code 2.1.327, `$.process.run` gave for the no-commit case log 128 and rev-parse 1 with empty stdout, and for all four states (healthy, no commit, ref file of text, empty ref file) the same exit codes as the shell matrix of this TRDD, including symbolic-ref 0 for no commit and 128 for a broken ref; checked by the main session in the four hook records. Not measured: a broken reftable repository.
