---
trdd-id: E6SJDWJT
title: NOTICE section 1 lists fast-json-patch and uuid which the bundles no longer carry
column: complete
status: archived
created: 2026-11-28T07:49:36+0100
updated: 2026-11-28T19:14:23+0100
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
approval-datetime: 2026-11-28T07:49:36+0100
implementation-commits: [a41a9a5]
---

# NOTICE section 1 lists fast-json-patch and uuid which the bundles no longer carry

The mods agent found (increment 2 report of TRDD-P0F9IGRW, reports_dev/mods-expert-developer-agent/20261128_073707+0100-p0f9-inc2.md) that NOTICE section 1 lists fast-json-patch and uuid, while the // node_modules/ path comments in the bin/lib/ bundles name only gray-matter, js-yaml, extend-shallow, is-extendable, kind-of, section-matter and strip-bom-string. A NOTICE that lists packages the shipped code does not contain misstates what is redistributed. Fix: derive the list from the bundles, correct section 1 (and its count), and decide whether card-graph.mjs, which also bundles packages, belongs in the heading.

## Approval log

- 2026-11-28T07:49:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T19:14:23+0100 — COMPLETE by main-agent@3-pillars-tasks-management. NOTICE fixed in a41a9a5; build_tools.py --check from an empty deps dir exit 0, run by the main agent 2026-11-28.

## Notes

2026-11-28 main agent: fixed in a41a9a5. NOTICE section 1 names all four bundles (card-graph.mjs bundles the same packages, so it belongs in the heading) and lists the 7 packages of the build metafile (extend-shallow, gray-matter, is-extendable, js-yaml, kind-of, section-matter, strip-bom-string); fast-json-patch and uuid are gone. It also credits scripts/gray-matter-engines.cjs, the modified copy of gray-matter's engines. Check: build_tools.py --check from an empty deps dir exit 0.

## Acceptance

- [x] NOTICE section 1 lists exactly the node_modules inputs of the build metafile and names all four bin/lib bundles.
- [x] The bundles rebuild byte-identical from an empty deps folder (python3 scripts/build_tools.py --check exit 0).
