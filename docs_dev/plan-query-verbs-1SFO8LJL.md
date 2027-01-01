# Plan of the query verbs (TRDD-1SFO8LJL)

Query verbs for trddgrep, prrdgrep and specgrep (TRDD-1SFO8LJL), condensed because this file replaced the earlier plan; copy onto the card when plan mode ends:
- Orders (owner, 2026-12-07): `trddgrep query -- <SQL>`, per-card `trddgrep <id|path> query -- <SQL>`, same for prrdgrep and specgrep; "a syntax as much as possible similar to SQL standard"; "the full frontmatter metadata should be stored as tables and is directly queryable with SQL"; "remember that the current grep-like syntax must remain."
- Facts: index is SQLite (`src/lib/pillar/index-db.ts`, schema 5); `records_fts` is never written (`index-build.ts:208`); `syncIndex` only for TRDD kind; `trddgrep query` today searches the word "query".
- Steps: (0) card hygiene on 1SFO8LJL; (1) Haiku probes P1 key inventory, P2 metadata-table cost at 10^3 to 10^5 cards (under 4 GB), P3 read-only open and TEMP VIEW, P4 multi-statement refusal, P5 flow-list parse; (2) design by an expert; (3) review by a different expert; (4) main agent accepts or rejects each part and copies it into the card; (5) implementation plan by the expert, reviewed by another; (6) atomic child cards; (7) workers implement with TDD.
- Open owner decisions: which expert, field names with or without `-step`, `creation_time` storage (UTC or local), id forms (`id` plus `id8`).
