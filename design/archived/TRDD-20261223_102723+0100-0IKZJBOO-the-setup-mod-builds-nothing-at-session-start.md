---
trdd-id: 0IKZJBOO
title: the setup mod builds nothing at session start
column: complete
status: archived
created: 2026-12-23T10:27:23+0100
updated: 2026-12-24T22:12:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [plugin-setup-mod, precompiled-binaries]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:27:23+0100
supersedes: [OIWGS6AX]
---

# the setup mod builds nothing at session start

Issue 69, from the project of the plugin validator, 2026-12-23. The USER ruled on 2026-12-03 that users never compile. hooks/plugin-setup runs scripts/build_tools.py when a file declared under bundles in setup.config.json is missing (runBuild in register.ts, buildDecision in logic.ts), and that script can download a build library. The built files ship with the plugin, so it happens only on a damaged install.

A missing or changed file is to be named, with the way to get it back (update or reinstall the plugin; the skill rebuild-binaries for a developer). Decide whether a tracked list of checksums finds a changed file, as the template of the validator does, and what then stays of the build key of setup.config.json, whose schema other plugins may copy.

## Acceptance

- [x] no session start runs a build or downloads a build library; a missing declared file is named with the way to get it back, held by a test
- [x] a declared file that differs from what was shipped is named too, or the card says why it is not looked for
- [x] issue 69 has the answer, and the config schema that comes out of this is stated there

## Design

Designed by the main agent on 2026-12-24 after reading hooks/plugin-setup/register.ts, start.ts, the config parser and the build part of logic.ts, setup.config.json and tests/plugin-setup-config.test.mjs. The mod code is written by the mods-expert-developer agent (PRRD G53.1).
1. The function build becomes bundles: it looks at each file declared under bundles for this platform and runs no process. All there: outcome none. Missing or empty: outcome missing, with one line for the person that names the files, says that the tools that need them cannot run, and says to reinstall the plugin; where the config names a rebuild skill, the line adds it for somebody who changed the source. A file the host refuses to show, and a platform with no entry, keep the lines they have now, without the words about a build.
2. setup.config.json loses build and gains rebuildSkill, the name of the skill or null. The parser refuses build, and schema becomes 2, because a copy of the config made for schema 1 would no longer be read. bundles, deps, rules and shims do not change.
3. The switch keeps its place in the list, with a name and a label that say what it does now: name a tool bundle that is missing. Somebody who had switched the build off is asked for nothing: the new function only prints a line, and only on a damaged install.
4. scripts/build_tools.py and the skill rebuild-binaries stay: they are for a person who changes src. Dead code goes: buildCommands, buildFailure, buildStartLine and their tests, and isNoStart when nothing else reads it.
5. A changed file is not looked for at session start. A rebuild after a change of src is allowed and would give a false warning at every start. One case is given up with it: a copy that was cut short and left a file that is damaged and not empty. The tool then stops with the syntax error of Node, which names the file, and rebuild-binaries check compares it with the source. A checksum list would find it at the start, at the price of reading 1.6 MB each time and of telling a rebuilt file from a damaged one. If the template of the validator has such a list, this is decided again in a TRDD of its own.
6. Tried on 2026-12-24 with the 0.2.4 plugin in a scratch config folder, after bin/lib/trddgrep.mjs was taken away and again after it was emptied: `claude plugin update`, `claude plugin install` and `claude plugin marketplace update` all succeed and bring nothing back at the same version. `claude plugin uninstall` followed by `claude plugin install` does, in both cases. Without `--keep-data` the uninstall also deletes the data folder of the plugin. So the line says: uninstall the plugin with --keep-data, then install it again; an update brings nothing back at the same version.
7. Tried after point 6, with the file taken away: the uninstall with --keep-data and the install bring it back in user, local and project scope, but only when both name the scope. Without --scope the uninstall of a local or project install is refused. So the line names the scope too.

## Evidence

- 2026-12-24, 7402c3a2: built by the mods-expert agent; the main agent read its change of the mod and, later that day, of the tests. No session start runs a process for the bundles; by the report of the agent, the test for that fails on the code before, which started scripts/build_tools.py. Missing, empty and non-file bundles are named with the way back. The commands were tried as the mod prints them, with the plugin name alone, in user, local and project scope, with the file taken away and with it emptied: it came back in all six cases. Run by the main agent: the three plugin-setup test files (156 tests), switches.test.ts (33) and tests/plugin-setup-config.test.mjs (11) pass. Not tried: a live session with a bundle taken away, and Windows. Two things to know: the check stops at a bundle that the host refuses to show, so the others are then not named; and a switch that was off under the old name plugin-setup.build is on again under the new one, which only prints a line.
- 2026-12-24: 0.3.0 (aa819a69) is published and installed. The four suite runs of that publish passed on this machine: two before the version bump (99 pytest tests each, which run every node test file) and two inside the push. On GitHub the runs of 0.3.0 failed on two other things (TRDD-HNBZOTR4).

## Approval log

- 2026-12-23T10:27:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T02:39:39+0100 — column → design. designed while 0.3.0 is being published.
- 2026-12-24T11:38:10+0100 — column → todo. design settled, the last open question was tried.
- 2026-12-24T11:38:15+0100 — column → dev. design settled, the last open question was tried.
- 2026-12-24T14:40:12+0100 — column → testing. waits for one full suite run.
- 2026-12-24T22:12:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.3.0, installed, and every box is met.
