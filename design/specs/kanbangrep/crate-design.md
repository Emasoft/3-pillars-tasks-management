---
title: kanbangrep crate design
card: TRDD-OUUP1GD8
plan: design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md (C6, K01)
status: draft
---

# kanbangrep crate design

The design record of the kanbangrep Rust crate. Each section names the card that decided it and the evidence behind it. Sections are added as their cards close; the crate does not exist yet.

## YAML frontmatter parser (TRDD-DO90L9NE, K01, rule C6)

**Chosen: saphyr-parser 0.3.3, pinned `=0.3.3`, used through its event stream only.** A shared layer (`fm`, std only) builds the tree from the parser's events, resolves plain scalars as js-yaml 3.15.2 does, and runs js-yaml's duplicate-key check. It also does gray-matter 4.0.3's and trddgrep's wrapper work: BOM, CRLF, the delimiter split, empty frontmatter, the language-fence and engine refusals, and the non-mapping refusal. The parser's own loader is never used. The reference is trddgrep's `parseFrontmatter` (oracle mode 4 of TRDD-8ZVBIW66), not bare js-yaml.

**Rule C6 as applied (2026-11-18):**
- Gate 1, zero divergences on the real frontmatters (5677 card files from 62 corpora, the private fixture set of TRDD-03LAU6AB): saphyr-parser 0, yaml-rust2 0, the hand subset parser 11 on its first run.
- Gate 2, fewest divergences on 2000 seeded mutations: saphyr-parser 159, yaml-rust2 159 (the same 159 files). A tie.
- The tie rule gives saphyr-parser 0.3.3 with our resolvers and duplicate-key check.

On the mutation set, every divergence of every candidate is "js-yaml has data, the candidate refuses": no wrong accept and no value difference. There were 0 crashes and 0 panics, nesting depth 70 included.

**Rejected:**
- yaml-rust2 0.13.0 (event API, loader unused): it passed gate 1 and tied gate 2, and lost on the tie rule. On extra hand-made cases it also refuses `[x: [1, 2]]`, which saphyr accepts.
- The hand subset parser: it failed gate 1 on its first run, with 11 divergences, all one construct (a one-pair mapping inside a flow sequence, `[a: b]`). Its later round r1 was fitted to the real set and is not evidence.
- serde_yaml and serde_yml: excluded before measurement (plan A21): serde_yaml is archived, and serde_yml has RUSTSEC-2025-0068.

**Known limits of the winner**, each to be handled in the parse layer of the crate:
- It refuses a tab after `:`, tab indentation and a comment glued to a double-quoted scalar (`"x"#c`), which trddgrep accepts. These are the 159 mutation divergences (84, 60 and 15). No real card holds them. Card: TRDD-2Y21BOFM.
- On hand-made cases it also refuses `[,]`, `[a,,b]`, a lone-surrogate escape and a flow continuation line at indent 0, which js-yaml accepts (yaml-rust2 refuses them too). Card: TRDD-RJEF2QTD.
- One wrong accept, on a hand-made case: an anchor on a first block key (`&k key: 1` with `*k`) is refused by js-yaml, while saphyr binds the anchor to the key (yaml-rust2 does the same). Card: TRDD-RJEF2QTD.
- A raw control character inside a quoted scalar is a gap of the shared layer, not of the parser (TRDD-QPCDG9CU).

**Not measured:** saphyr-parser 0.3.4.

**Evidence.** The stage 1, 2 and 3 reports are named on TRDD-DO90L9NE. Probe sources, the lock and the fixtures are gitignored (`scripts_dev/k01-yaml/`, `tests_dev/kanbangrep/real-frontmatter/`); their hashes and commands are on that card. The lock pins saphyr-parser 0.3.3 and yaml-rust2 0.13.0, the versions measured. The crate re-runs this differential against the oracle when it is built.
