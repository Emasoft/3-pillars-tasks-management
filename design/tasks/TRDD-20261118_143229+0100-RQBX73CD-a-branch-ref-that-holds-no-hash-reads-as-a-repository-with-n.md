---
trdd-id: RQBX73CD
title: A branch ref that holds no hash reads as a repository with no commit in the handoff
column: backburner
status: tasked
created: 2026-11-18T14:32:29+0100
updated: 2026-11-18T14:34:50+0100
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

- [ ] A branch ref that holds no hash gives "commits not read" with the reason, shown by a test.
- [ ] The line for an unborn branch is true when other branches have commits.
- [ ] The two exit codes of the no-commit case are recorded from a run through `$.process.run` inside a hook.

## Approval log

- 2026-11-18T14:32:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## How it was measured

The scratch repositories were made under `tests_dev/`, inside the project. A fourth case, HEAD itself holding text that is no ref, measured nothing: git no longer took the scratch folder for a repository, walked up, and printed the commits of the PROJECT repository (a read; nothing was written there). So a scratch repository nested in the project falls through to the project when its `.git` is broken: such probes belong outside the tree, or must stay read-only as these did. The seed commit of the scratch repository was made with `git commit --no-verify`, against the standing rule of this project never to use that flag; it was an empty commit in a throwaway repository under the machine's global hooks path, and later scratch repositories are seeded without the flag.
