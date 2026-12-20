---
trdd-id: YL2G5YCT
title: strict CPV validation v5.32.1 fails with 9 critical and 6 major findings, security gate A and shipped Rust source
column: todo
status: tasked
created: 2026-12-20T15:52:27+0100
updated: 2026-12-20T15:54:31+0100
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
approval-datetime: 2026-12-20T15:52:27+0100
---

# strict CPV validation v5.32.1 fails with 9 critical and 6 major findings, security gate A and shipped Rust source

Found 2026-12-20 by running the strict validator once on the branch tree (uvx --from git+https://github.com/Emasoft/claude-plugins-validation@v5.32.1 --with pyyaml cpv-remote-validate plugin <repo> --strict), exit 1; the command RAN and nothing refused it this time, so the earlier belief that an allow rule was the blocker is wrong. Full output read whole; a copy is in reports_dev/cpv-validator/20261220_155500+0100-strict-validate-v5.32.1.txt (gitignored). Counts: CRITICAL 9, MAJOR 6, MINOR 1, NIT 3, WARNING 7. Findings that block a publish: (1) skillaudit code_execution CMD_INJECTION in bin/lib/trddgrep.mjs line 12093, hooks/design-guard/logic.ts lines 661, 795, 801, 829, 1063, 1148 (258 demoted, needs review) and src/lib/pillar/sqlite-loader.ts line 199; REVERSE_SHELL at hooks/design-guard/logic.ts 611; RESOURCE_ABUSE at logic.ts 607 and 1196. The validator says these are shapes the gate treats as executable and wants each made irreversibly inert (devitalizer agent) or flagged as load-bearing; the design-guard file holds the shell-write detector, so the findings are likely its own detection patterns, NOT confirmed by reading those lines. (2) RC-NONSTD-DIR-001 and RC-SHIP-BINARY-ONLY-STRICT (MAJOR): native/ ships Rust source native/kanbangrep/src/main.rs; the validator wants only the built binary in bin/ or the declared exception cpv.canon none in the manifest. (3) RC-164 MAJOR: hooks/tests/design-guard.test.ts line 248, a chmod +x of design/tasks/TRDD-1.md. (4) MAJOR absolute path /lib/ld-musl-* in TRDD-0L8OPJFX line 61. Advisory: rules content about 33,557 tokens against a 10,000 budget; 18 of 34 components have no test reference; RC-DATA-INSTALLER-001 no SessionStart installer for runtime dependencies; markdownlint MD047 and MD011 in two files; shellcheck SC2034 in scripts/find-node.sh line 27; scripts/cpv_network_resilience.py shebang not executable. Owed: read each flagged line, decide inert or load-bearing per finding, then re-run. Not decided here: whether publish.py applies the same gate and whether v0.2.4 passed it.

## Notes

- 2026-12-20 flagged lines READ (tldr body, each range whole), by the shape of the code. sqlite-loader.ts 199 and its bundle copy trddgrep.mjs 12093: this.exec of a template literal holding 'PRAGMA busy_timeout = <constant>', a SQLite statement on an open connection, not a shell; the shell-exec rule matches exec( with a template. design-guard logic.ts 258: one-character compare in a shell-text parser (already demoted). 607 and 611 are word tables (WRAPPER_WORDS: timeout, flock, uv run; TYPISTS: tmux, screen, osascript, expect, claude), 661 a table of pillar CLI write verbs, 795 to 801 a parser that splits interpreter arguments (-e, -c, -p) into code and files, 829 a regex for perl and ruby in-place flags, 1063 and 1148 big regexes that NAME write commands to detect them, 1196 a function that compares a spawn record. By these reads none of the flagged lines runs a shell command or opens a socket; they are detection data and parsers of the design guard, and the validator flags the command words they contain. The scan result stays INVALID until each is made inert or flagged; the guard cannot lose them (they are its function), so the likely route is a flagged exception, which is a decision, not a mechanical fix. Not read: how the validator decides, and the lines of the second finding class (RC-164, absolute path). Dependencies named: (a) native/ removal or the manifest line cpv.canon none changes what the plugin declares and touches the 191 kanbangrep stub cards under TRDD-0L8OPJFX, so it is a design decision for the owner; (b) scripts/publish.py stage 5 runs 'uvx cpv-remote-validate plugin . --strict' (read in the search of publish.py, also G3 and the CI-parity stage 8), so the same gate blocks publish.py; (c) whether v0.2.4 passed the same gate was not checked. The reports_dev copy is untracked (git ls-files lists nothing); the ignore rule itself was not read. Correction to the KBT7IQCT note: the validator was permitted today; why jev-auto-allow refused it earlier is unknown, so the allow rule is not ruled out.

## Approval log

- 2026-12-20T15:52:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T15:52:37+0100 — column → todo by main-agent@3-pillars-tasks-management. validator findings block the publish; reads owed.
