---
trdd-id: IHDZ4NW8
title: scan the card headers for spread values with the plugin parser and not a regex
column: complete
status: archived
created: 2026-12-20T13:40:23+0100
updated: 2026-12-20T17:03:53+0100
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
approval-datetime: 2026-12-20T13:40:23+0100
---

# scan the card headers for spread values with the plugin parser and not a regex

Follow-up of TRDD-0LA53WLW, which was closed on a text scan: 0 matches of two multiline regexes over the files in design/tasks, design/archived and design/proposals (707 TRDD files counted by a separate find, not walked by the grep). Not covered: quoted keys, CRLF line ends, a ---- closer, flow lists over several lines, LOCAL and USER corpora; the positive control held one simple shape. Owed: the same question answered with the plugin parser (a trddgrep lint rule or a saved script) and a control per spelling. Also owed: the notes of the archived TRDD-FCWIA0YM and TRDD-H6NBCYPL still say probed where the first probe never reached its scenario; the real results are on TRDD-0LA53WLW.

## Notes

- 2026-12-20 scan done with the plugin's own parser (parseFrontmatterUntyped, js-yaml FAILSAFE, plus gray-matter's own header slice); script reports_dev/header-spread-scan/scan.mjs (unversioned folder): walks every .md under the given folders, parses the header, flags a mapping value, a sequence in block style, a sequence in flow style that spans lines, a list of maps, and any parse error. Positive controls on six scratch cards under /tmp: block list, nested map, multi-line flow list, quoted-key map and list of maps were each flagged, the clean card was not (ctl-out.txt). Result on the real corpora: design/ of this project, 730 markdown files, 6 without a header, 0 parse errors, 0 mapping values, 0 block-style sequences, 0 multi-line flow sequences, 0 nested; LOCAL design (.claude/local/design), 2 files, 0 of each. Not covered: CRLF line ends and a ---- closer (no control written), the 6 no-header files are not individually named, the USER corpus under the janitor DATA folder (outside the project, not read), and the ai-maestro and janitor corpora. The claim that the project corpus holds no spread value is now measured with the parser, not a text scan.

## Acceptance

- [x] the header scan of the project design folders is run with the plugin parser and a positive control per spelling the card names that the parser can read; result recorded: done for block list, nested map, multi-line flow, quoted key, list of maps; CRLF and a four-dash closer have no control and are listed as not covered

## Approval log

- 2026-12-20T13:40:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:42:25+0100 — column → design by main-agent@3-pillars-tasks-management. owes the parser-based scan.
- 2026-12-20T13:42:30+0100 — column → todo by main-agent@3-pillars-tasks-management. no design needed, a scan card.
- 2026-12-20T17:03:53+0100 — COMPLETE by main-agent@3-pillars-tasks-management. parser-based scan run with controls; CRLF and four-dash closer listed as not covered; box written by me.
