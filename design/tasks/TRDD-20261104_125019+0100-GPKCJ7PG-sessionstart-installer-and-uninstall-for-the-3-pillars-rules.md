---
trdd-id: GPKCJ7PG
title: SessionStart installer and uninstall for the 3-pillars rules
column: todo
status: tasked
created: 2026-11-04T12:50:19+0100
updated: 2026-12-27T00:45:30+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T12:50:19+0100
parent-trdd: 53GAE0MO
implementation-commits: [8d48815, 4fe6e38]
pre-block-column: 
blocked-by: []
---

# SessionStart installer and uninstall for the 3-pillars rules

## Approval log

- 2026-11-04T12:50:19+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-10T21:07:11+0100 — column → dev. review: 2 of 5 open boxes (launcher cache-layout, uninstall-no-rules-dir) are workable without publish; publish-gated boxes noted in card body Cleared blocked-by (--clear-blocker override).
- 2026-11-10T21:15:22+0100 — column → backburner. review: 2 independent boxes workable but not being worked this session; publish-gated boxes need owner decision first; backburner is honest deferral, dev claims activity that is not happening
- 2026-11-10T21:20:50+0100 — column → todo. review: backburner was wrong — 2 of 5 boxes are workable without publish; todo is honest (not-started, pickable up); 3 boxes publish-gated noted in card body

## Acceptance

- [x] R1 rules/*.md to ~/.claude/rules/, rules/references/*.md to <CLAUDE_PLUGIN_DATA>/rules-reference/, references before rules; {{3P_DATA_DIR}} substituted (~/ form under HOME) before hashing and comparing
- [x] R2 marker line at byte 0, no BOM: <!-- 3-pillars-tasks-management:installed-rule version=<v> sha256=<body hash> -->; never the janitor marker string
- [x] R3 the three contested rules written only when no user-scope ai-maestro-janitor entry exists or every one is >= 3.9.0 (numeric semver); deferral note in additionalContext only
- [x] R4 janitor-stamped copy whose BODY sha256 is in rules/known-janitor-bodies.json retaken without backup; other janitor copies and edited own copies backed up (<name>.bak-<ts>, wx, deduped by bytes); unmarked foreign files refused
- [x] R5 D7 list empty: governance-trdd-kanban.md, trdd-read-whole-card.md, governance-trdd-kanban-full.md never written
- [x] R6 harness agents skipped with the janitor signal (AIMAESTRO_AGENT/THIS_IS_AIMAESTRO truthy, or AMP_AGENT_ID/AID_AUTH set)
- [x] R7 byte-compare rewrite with the no-ping-pong rule; second run writes nothing; one normalize function for path comparisons
- [x] R8 lock in DATA tried once, temp file + rename, one JSON object on stdout, exit 0, systemMessage only when something was written, backed up or refused; DATA unset writes nothing
- [x] R9 bash launcher finds Node >= 18 and prints the JSON even when none is found; hooks.json SessionStart entry after ensure-deps with timeout
- [x] R10 uninstall removes only marked files, backs up edited ones and reads the backup back byte-identical before removing; command says run it BEFORE /plugin uninstall
- [x] R11 tests/installer.test.mjs and tests/uninstall-rules.test.mjs (temp HOME/DATA, spawn timeouts), every assertion seen failing once; .deps/ in .gitignore

## Round 2 (after review of 668767e)

- [x] R1 Lock: a wx lock FILE holding JSON {pid, startedAt, token}; broken only when its pid is dead (ESRCH) or it is older than 120 s, by rename to a unique name, re-read, token check, put back by link when it changed; one retry of the create; release only on our token; every lock fs call guarded into a note; temp names pid + random; test: 6 parallel installers all exit 0 with valid JSON, files byte-identical to one run, no lock or temp file left; a dead-pid lock is broken; a live pid younger than 120 s is respected
- [x] R2 Fail-closed gate: a missing, unreadable or non-JSON installed_plugins.json, or plugins not an object, closes the gate for the three contested rules with the reason noted; a user-scope janitor entry whose version is not semver counts as old; a test for each
- [x] R3 Harness skip: the first skip per plugin version (tracked in the DATA dir) is a systemMessage naming the variable that triggered it; later skips at that version are additionalContext only; test
- [x] R4 Uninstall runs through the same Node discovery as the installer (sibling launcher); commands/3p-uninstall-rules.md calls the launcher; test it runs with PATH holding no node but a discoverable one, and prints a clear message when none is found
- [x] R5 Plan section 4 states the gate as built (user-scope entries of keys starting ai-maestro-janitor@, numeric semver, fail closed on a missing or unreadable list or an unparsable version) and points at the Janitor coexistence bullet by name

## Round 3 (after review of 4700f92 and an outside-model read)

- [x] I1 Config root: the Claude config dir is CLAUDE_CONFIG_DIR (~ expanded, resolved) when set and non-empty, else <home>/.claude; used for the rules dir, installed_plugins.json, the D7 never-write set and the uninstall; both ways tested
- [x] I2 Gate closed because installed_plugins.json is missing, unreadable or malformed, or a user-scope janitor version does not parse: the first such session per plugin version gets a systemMessage saying the three rules were not installed and why (tracked in the DATA dir); later sessions additionalContext only; the ordinary janitor < 3.9.0 deferral stays additionalContext only; test
- [x] I3 parseSemver anchors the whole string (optional v, three numeric parts, optional -prerelease, optional +build); a prerelease sorts below its release, build metadata is ignored, anything else is unparsable (gate closed); every caller checked; tests 3.9.0-beta closed, 3.9.0+b1 open, 3.10.0 open, 3.8.13 closed, 3.9 closed, 3.9.0.1 closed
- [x] I4 The DATA dir is created at the same expanded and resolved path every other use reads, never path.resolve of a string starting with ~; test CLAUDE_PLUGIN_DATA=~/d under a temp HOME lands at <HOME>/d with no ~ directory in the cwd
- [x] I5 Test only: a leftover 0.1.0 lock DIRECTORY at the lock path is judged by age (old broken, fresh skips), the install never throws, the JSON is valid
Rejected, no change: the outside model's suggestion that a missing rules/known-janitor-bodies.json become an empty map. The file ships with the plugin, so its absence is a packaging error, and main() already reports it to the USER as a systemMessage; no fallback (fail fast).

## Round 4 (after review of 301ec14)

- [x] I6 The undecidable-gate notice record (GATE_NOTICE_NAME in the DATA dir, written by firstAtVersion) is removed on every run where the gate could decide (open, or closed only because the janitor is < 3.9.0), so: list breaks (notice shown) -> list repaired -> list breaks again at the SAME plugin version shows the notice again; test that exact sequence
- [x] I7 uninstall also discovers DATA dirs at <configDir(env, home)>/plugins/data/3-pillars-tasks-management-* (any marketplace suffix), so references are removed even when no installed rule names its DATA dir and neither --data-dir nor CLAUDE_PLUGIN_DATA is given; test with CLAUDE_CONFIG_DIR set and unset
- [x] I8 Plan section 4: the rules dir and installed_plugins.json are read under CLAUDE_CONFIG_DIR when set (else ~/.claude), and a gate that cannot decide (unreadable list, non-semver version) tells the USER once per plugin version, re-armed whenever the gate could decide

## Data-dir shims (2026-11-04)

- The installer writes <CLAUDE_PLUGIN_DATA>/bin/<tool> for every executable in <root>/bin, with the version and the resolved root baked in; an existing shim is rewritten only when the session is newer, the baked root is gone, or it is a same-version repair; files carry the marker "# 3-pillars-tasks-management:data-bin-shim" and uninstall removes marked shims only.
- Decided 2026-11-04 by this session: shims are written in ai-maestro harness sessions too (rules stay skipped there); the shim exports its own CLAUDE_PLUGIN_DATA and the launcher ignores an inherited one naming another plugin, because a janitor hook would otherwise pass the janitor's data dir.
- Deferred: a static shim that reads installed_plugins.json at run time, which would follow updates and downgrades without a SessionStart; the frozen path stays the same, so it can replace the internals later.
- Shim errors reach the USER message every session while they persist: a broken frozen path is worth repeating.
- [x] Launcher: anchor the cache-layout match on the LAST /plugins/cache/ segment (##*/plugins/cache/ for the root part and %/plugins/cache/* for the prefix), so a CLAUDE_CONFIG_DIR under a path containing /plugins/cache/ still derives. An installed launcher prints NOTHING about any inherited CLAUDE_PLUGIN_DATA (the earlier "note only a 3-pillars-tasks-management-* value" is dropped: a data-dir name cannot tell this plugin in marketplace "kanban-mkt" from a sibling plugin, and stderr carries the exit-3 omitted-card names consumers parse).
- [ ] At the user-scope install: verify ~/.claude/plugins/data/ holds exactly 3-pillars-tasks-management-emasoft-plugins (the name the launcher derives) and that trddgrep through the shim loads its index; record the observed names.
- [x] Known limitation (README too): a USER who deliberately installs an older version keeps the shim on the newer cache dir until Claude Code removes it; fixed only by the deferred installed_plugins.json shim.
- Note (not a task): 69c96b7's message says "three review rounds"; rounds 1-2 were reviewed before the commit and round 3 after it. c16d702's "Lint shows no finding on this card" refers to a lint run before those boxes were added.
- [x] the D7 takeover into ~/.claude/rules-reference/ (when it lands) sits behind PRESENT and the installPath self-check
- [x] uninstall is tested with no <cfg>/rules dir
- Measurement behind the self check (2026-11-04): the janitor's user-scope installPath equals the expanded ${CLAUDE_PLUGIN_ROOT} of its skills, also after realpath; 103 user-scope keys, all boolean in enabledPlugins.
- Post-install check: after the user-scope install, the SessionStart additionalContext must say the rules were written, not "this copy is not the user-scope install".
- Disposition (2026-11-04, accepted): two copies at different versions sharing one DATA dir, both CANNOT TELL, re-announce the notice on alternating sessions. Rare, and it repeats a true notice.
- Disposition, round 4: SF2 rejected: parseSemver in scripts/install-rules.mjs takes one parameter and does String(v ?? "").
- Disposition, round 4: N3 accepted: releases carry no +build metadata.
- Disposition, round 4: N5 accepted: the strict settings.json read may be stricter than Claude Code's loader; it fails closed, is told once per version, and matches the parity rules.
- Disposition, round 5 S1 (accepted gap): an older cache copy stays quiet while the newer dir of the same marketplace key exists and the old copy keeps being run. It is bounded because the installer never deletes. The lastUpdated time bound is not implemented. myKey assumes the cache dir segment equals the marketplace name (measured on this host); a mismatch fails loud.
- Disposition, round 5 nits: N1 the duplicate unreachable return was removed; one is left. N3 the myKey WHY is recorded here. N4 declined (a test-comment nit).
- Correction to the 4fe6e38 message (recorded here, not amended: SHA 4fe6e38 was already sent to the janitor session as a 3.9.0 build precondition, and amending would orphan it): shims are written by every copy that has a DATA dir and a readable plugin.json version, not by "every copy".
- Correction to 4fe6e38: a --plugin-dir checkout installs no rules unless installed_plugins.json lists it as a user-scope installPath.
- Correction to 4fe6e38: "could overwrite" applies to a newer copy or a first write, not to a same-version copy that names another existing DATA dir (per the plan section 4 ping-pong contract, not a measurement).
- Correction to 4fe6e38 and 8d48815: the typecheck matched by count (27), not by error list.
- Correction to 4fe6e38 and 8d48815: per-file counts were read from the raw logs: all 31 files show fail=0 on Node 22 and on Node 26.

## Publish-gated boxes

Boxes 72 (user-scope install verification), 73 (README known limitation, TRDD-M6CXTR4L), 75 (D7 takeover behind PRESENT) are publish-gated until TRDD-M6CXTR4L reaches complete or published. Boxes 71 (launcher cache-layout anchoring) and 76 (uninstall with no rules dir test) are workable without publish.
2026-11-29: R3 and R4 above describe scripts/install-rules.mjs before commit 29a7301 removed the janitor gate and the retake; the setup mod (hooks/plugin-setup) refuses a same-named unmarked file instead. Follow-up: TRDD-8A0PDOEK.

## Notes

2026-12-26, open boxes measured. Launcher: anchored on the last plugins/cache segment, prints nothing about an inherited data folder; tests/launcher-entry.test.mjs holds both (the case with an outer plugins/cache, and the test of the ignored variable). Install: the data folder is 3-pillars-tasks-management-emasoft-plugins as the launcher derives it; beside it lies 3-pillars-tasks-management-inline, which Claude Code makes for sessions started with --plugin-dir, so exactly one was too strict a word; trddgrep env through the installed shim names the index of this project and the bundle of 0.5.0. Takeover of the three user files: void, the list is empty (R5) and the presence check is gone (29a7301). The README line on an older version is being written with other README work.
2026-12-26, correction: the box on the user-scope install was ticked and is open again. The plugin is installed for this project alone (local scope), so what the box asks for has not taken place; what was seen there is in the note above.
2026-12-27: the README says that the shims follow the newest version that has started a session (fcc11221). Open is the user-scope install alone, which is a decision of the USER.
