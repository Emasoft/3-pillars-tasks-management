# llm-ext classifier commands for J1 J2 J3 (read-only)

Only `--help` was run on llm-ext. No classify, llm, scan or scout action was run. Help files: `<workspace>/3-pillars-tasks-management/reports_dev/cheap-worker/llm-ext-help/<name>.txt`. Reference: `<workspace>/llm-externalizer/skills/llm-externalizer-cli-reference/` (short name `REF`). Help text itself cuts long descriptions with `...`.

## a. Candidates per job

### J1 requirement sentences in a long prompt, earlier prompts as context

Candidate 1: `classify requirements` (help file `classify-requirements.txt`)
- Description line (by the help text): `Classify decision "requirements" (catalog spec; flags, defaults and ranges are generated from it).` No purpose line in help.
- Purpose (by the reference, REF classify.md:442): "the sentences labelled `requirement` with confidence at or above `--min_confidence` are returned verbatim, in prompt order. Every sentence is also returned with its label"; "The prompt is split into sentences in code".
- Input (help): `  llm-ext classify requirements <file, - for stdin> [--max-bytes N] [--flag value ...]` and `  llm-ext classify requirements --input <file.json> [--flag value ...]   (or the JSON input on stdin)`
- Context (help): `  --context         [string] File with the earlier messages of the conversation (- reads stdin), used as background for...`
- Threshold (help): `  --min_confidence  [number] --min-confidence: a sentence is a requirement only when its label is requirement and its... (default 0.6, range 0..1)`
- Size (help): `  --max_bytes       [number] Files over this many bytes are skipped and listed; an --items file or stdin over it is...`
- Output (help): `  --json            [boolean] Print the JSON envelope instead of the text form.`
- Labels or modes: none in help.
- Accepted profile types (help): `classifier`.
- Ref JSON input (REF classify.md:444): "JSON input form: `{"prompt": "...", "context": "..."}`, `context` optional, no other key"; context "never scored" (classify.md:444).
- Code blocks (REF classify.md:489): "Fenced code blocks ... are kept in `sentences` with `kind: "code"`, `label: null`, `accepted: false` and are never scored."
- No grouping (REF classify.md:490): "two consecutive sentences that form one requirement are returned as two rows".
- Known limit (REF classify.md:493): "The `--min_confidence` gate (default 0.6) usually keeps such sentences out, not always."

Candidate 2: `classify filter` (help file `classify-filter.txt`)
- Description line (by the help text): `Classify decision "filter" (catalog spec; flags, defaults and ranges are generated from it).`
- Usage (help): `  llm-ext classify filter "<question>" <files, directories, globs, - for stdin> [--items FILE] [--lines] [--flag value ...]`
- `  --lines            [boolean] Judge each non-blank line of every input as its own item (ids name:N).`
- `  --threshold        [number] p at or above which an item is matched (default 0.5, range 0..1)`
- Context: NO `--context` line in the help text. REF classify.md:507 (JSON only): "Text-items mode: `question` and `items` (at least 1, each `text` not blank, `id` optional and any non-empty string such as a path) required; `context` optional."

Candidate 3: `classify label` (help file `classify-label.txt`). Help: a label command with a context flag; the help describes labels, not requirement detection. `  --context          [string] File of earlier messages (- reads stdin) as background, never scored; sent with every request.`

### J2 DUPLICATE of one existing rule (same meaning, different words)

Candidate 1: `classify find`, json mode (help file `classify-find.txt`)
- Description line (by the help text): `Classify decision "find" (catalog spec; flags, defaults and ranges are generated from it).` No purpose line.
- Usage (help): `  llm-ext classify find --input <file.json> [--flag value ...]   (or the JSON input on stdin)`; positional form `"<query>" <files...>` gives files mode (REF classify.md:535).
- `  --answered         [number] --answered: json mode, lowest exists probability that counts as answered (default 0.7, range 0..1)`
- `  --absent           [number] --absent: json mode, exists probability below this is absent (between absent and answered is... (default 0.35, range 0..1)`
- `  --top              [number] --top: how many ranked candidates (json) or lines (files) to list (default 5, range 1..100000)`
- Input (REF classify.md:535, quoted in part): "`query` non-empty, `items` at least 1 (`text` required), `mode` `json` (default) or `files`. In `json` mode the items are candidates and 2 to 250 are required (`find.ts`)"; `ranked` "probabilities are relative among the candidates"; `exists` and `status` "are the absolute answer".
- REF classify.md:535, its own live run: "So `find` detects a duplicate (r1) and does not flag a related older rule (r2) as present."
- REF requirements-pipeline.md:108: "in these runs find did not report the earlier version (r2) as present. Use `exists` and `status`, never the rank alone."

Candidate 2: `classify label` with classes (help file `classify-label.txt`); the recipe method, REF requirements-pipeline.md:114-141
- `  --labels           [string] Classes as "a:hint,b": comma separated, text after the first colon is the hint (2 to 255...`
- `  --labels_json      [string] Classes as a JSON object {"label": "description"}, or @file holding one (2 to 255 labels).`
- `  --default          [string] Default label of every choice question over text; a chunk whose top label is the default...`
- `  --min_confidence   [number] --min-confidence: below this a label is listed as low confidence (default 0.6, range 0..1)`
- `  --auto             [number] --auto: lowest confidence that makes a label automatic (must be >= --min-confidence) (default 0.85, range 0..1)`
- `  --margin           [number] --margin: lowest gap between the top two class probabilities for an automatic label (default 0.5, range 0..1)`
- `  --items            [string] JSONL file of items ({"id","text"} per line, or plain lines); - reads stdin.`
- REF requirements-pipeline.md:116: "`classify label` with three classes, one run per candidate rule. The item holds the new phrase and one existing rule; the class descriptions carry the definitions."
- Class duplicate (REF requirements-pipeline.md:123): "the new phrase asks for the same thing as the existing rule, in other words"
- Decision rule (REF requirements-pipeline.md:141, "rule of this document, not measured"): "duplicate wins if any candidate is `duplicate` with confidence >= 0.6; otherwise updated_version if any candidate is `updated_version` with confidence >= 0.6; new if every candidate is `new`". Same line: "Gap: no single command returns duplicate / updated version / new yet".
- Reference's own run, exact row (REF requirements-pipeline.md:137): `| r1 | duplicate | 0.70 | 0.80 / 0.19 / 0.01 | false | true |`. Same reference, line 141: "Here r1 at 0.70 passes but is below the 0.85 `auto` line, so `review` is true."

Candidate 3: `llm sem-deduplicate` (help file `llm-sem-deduplicate.txt`; REF SKILL.md:43: "| Remove semantically duplicate phrases from a list | `llm sem-deduplicate` |")
- Description line (by the help text): "Semantically deduplicate a list of phrases (TRDD-SYEH38AV): phrases that mean the same thing with different words ('computer programming' vs 'coding', 'rasterize' vs 'render to image') are collapsed to the single best phrase."
- Input (help): `  --input_content  [string] Inline phrase list (alternative to input_file).` and `  --input_file     [string] Path to the phrase list (one per line, JSON array, or comma-separated).`
- Help: "INPUT: one phrase per line, a JSON string array, or a comma-separated line — via input_file or input_content." The help describes one list only; it has no candidate-versus-rule input.
- Accepted profile types (help): `local, free, paid`.
- Output (REF requirements-pipeline.md:174): "This command has no `--output_dir`; the report goes to the default reports folder, or to the folder in the environment variable `LLM_EXT_OUTPUT_DIR`."
- Limit (help; REF session-and-llm.md:257): "600s base timeout per call."
- 10k+ pointer: help says "For 10k+ item corpora use cluster_synonyms instead"; REF session-and-llm.md:251 says "use `llm-ext llm cluster` instead" (conflict 3 below).

Candidate 4 (help: documented for large corpora): `llm cluster` (help file `llm-cluster.txt`)
- "PURPOSE: aggregate synonymous / equivalent-meaning items across a large term set. ... NOT a word-level synonym lookup — the unit of comparison is the full sentence/label."
- "SCALE: ... tens-of-thousands to low-hundreds-of- thousands of items on a typical Node heap with the default 384-dim embeddings, more with policy.compute_embeddings=false."
- `  --input_file       [string] (required) Absolute path to a JSONL file. Each line is a JSON object with an 'id' (string) and a...`
- Accepted profile types (help): `local, free, paid`.

Candidate 5: `classify compare` (help file `classify-compare.txt`): no description beyond the generic line; no relation labels named (see J3 and section f).

### J3 ANOTHER VERSION of one existing rule (same subject, changes, additions or removals)

Candidate 1: `classify label` with an `updated_version` class (same help as J2 candidate 2)
- Class updated_version (by the reference, requirements-pipeline.md:124): "the new phrase changes, extends or refines the same requirement as the existing rule: same subject, different or additional detail"
- The class text names changes, extensions and refinements. It does not mention removals (checked by reading that line).
- Rule (requirements-pipeline.md:141): "updated_version if any candidate is `updated_version` with confidence >= 0.6".
- Reference run (requirements-pipeline.md:112): "label on r2 gave updated_version, confidence 0.89 (probabilities 0.01 / 0.93 / 0.06)."

Candidate 2: `classify verify` (help file `classify-verify.txt`)
- Description line (by the help text): `Classify decision "verify" (catalog spec; flags, defaults and ranges are generated from it).`
- `  --auto         [number] relation confidence at or above which a grounded verdict is auto-accepted (default 0.8, range 0.5..1)`
- `  --subject_at   [number] same-subject probability a contradiction needs; lower and it is unknown (default 0.5, range 0..1)`
- `  --input        [string] Path of the JSON input file; without it the JSON is read from stdin.`
- REF classify.md:32-57: flag table and example only, no prose. Relation labels not named.

Candidate 3: `classify compare` (help file `classify-compare.txt`)
- `  --auto         [number] --auto: lowest top probability that makes a relation automatic (default 0.85, range 0..1)`
- `  --margin       [number] --margin: lowest gap between the top two relation probabilities for an automatic relation (default 0.5, range 0..1)`
- The word "relation" is used, but no relation label list appears in the help or REF (grep of the skill folder for relation, contradict, same-subject: only classify.md:42, 51, 258, 263 and requirements-pipeline.md:124).

### Checked outside the J1 to J3 candidates, and conflicts (stated, not resolved)

- `classify extract` (help file `classify-extract.txt`): `  --candidate_cap  [number] --candidate-cap: most regex matches kept per field; more are cut and the field cannot be... (default 20, range 2..100)`. Help: regex matches per field; help names no sentence or rule input.
- `classify check` (help file `classify-check.txt`): `  --preset       [string] Which check: invariant-check or criterion-vs-tests (the JSON input must not hold `preset` too).` Only these two presets are named in help.
- `classify decide` (help file `classify-decide.txt`): only the generic description line, `--default`, `--input`, `--chunk_chars` and output flags; no label, pair or threshold flag.
- Conflict 1: `--max_bytes`. Help (cut by the help itself, "...over it is...") says "Files over this many bytes are skipped and listed". REF classify.md:491 says "a prompt file over `--max_bytes` is not refused; it keeps its last lines and drops the start". Possible conflict, not resolved.
- Conflict 2: REF classify.md:507 says the filter JSON form takes `context`; the filter help has no `--context` line.
- Conflict 3: sem-deduplicate help says `cluster_synonyms`; REF session-and-llm.md:251 says `llm-ext llm cluster`. Card Q2VTMG4P (section e) states the same: `cluster_synonyms` in code, real command `llm cluster`.
- Conflict 4: fallback tense, see section c.

## b. Input form of `classify compare` and `classify decide`

- Help, both (`classify-compare.txt`, `classify-decide.txt`): usage `  llm-ext classify compare [--flag value ...]` and `  llm-ext classify decide [--flag value ...]`; the only input line is `  --input        [string] Path of the JSON input file; without it the JSON is read from stdin.` No pair, item or label flag in help.
- REF classify.md:250-251 (compare): "Usage: `llm-ext classify compare [--flag value ...]`" and "Bare argument: none (everything goes through flags)".
- REF classify.md:271 (compare example): `llm-ext classify compare --input ./request.json`.
- REF classify.md:226 and 245 (decide): `llm-ext classify decide [--flag value ...]`; example `llm-ext classify decide --input ./request.json`.
- REF classify.md:20 and 495: the JSON-shape section is titled "Request JSON shapes (`--input` of `classify filter`, `label`, `find`)". It covers only filter, label and find.
- REF SKILL.md:158 (the only prose naming both): "Per-item verdicts with probabilities (verify, screen, filter, label, rank, find, decide, compare, extract, audit, review, check, findings, test-output) | `classify <decision>`". It lists both as per-item verdict commands and gives no input form.
- Card Q2VTMG4P, 2026-11-04 audit line: "request JSON shapes are documented nowhere". Its later doc commit 49dfb148 documents filter, label and find (its own STATE line).
- Nothing found: a JSON shape for compare or decide; whether one pair or many per call.
- Shapes that do exist (abbreviated, REF): label, classify.md:519-521: `{"mode": "json", "purpose": "...", "context": "...", "default": "new",` / `"items": [{"id": "pair", "text": "..."}],` / `"classes": [...]}`; "`items` at least 1 (`text` required, `id` optional)" (classify.md:524). find, classify.md:531 (abbreviated): `{"query": "...", "mode": "json", "items": [...]}`.

## c. Local fallback (mlx-decision, elephant-1)

- elephant-1: NOTHING FOUND. Case-insensitive `grep -rni elephant` over the whole skill folder: no match (exit 1).
- mlx-decision mentions in the skill folder: classify.md:555-556; models-and-settings.md:22, 284, 289-303; consumer-guidelines.md:88; SKILL.md:116, 161.
- REF classify.md:552, heading: "Local decider fallback (in a build that includes it; in no release yet):". It sits inside the `classify ping` section (classify.md:537-565).
- REF classify.md:554: "When: only after the remote decision call fails or times out. ... The fallback is on by default and can be turned off".
- REF classify.md:555: "Where: the mlx-decision server that runs as a machine-wide singleton, looked up at the configured decider address first, then (macOS only) among the mlx-decision servers running on this machine. llm-ext never starts or replaces that server."
- REF classify.md:557: "Time: the fallback has its own 30 s cap".
- REF models-and-settings.md:284: "When the remote decision call fails, `llm-ext llm ping` and the classify decider can answer from the local mlx-decision server instead."
- REF models-and-settings.md:290 and 299: `enabled: true` is the default; `url` "Default `http://127.0.0.1:8123`, the port of the login agent. On macOS the running mlx-decision servers are also searched when this address does not answer."
- REF consumer-guidelines.md:88 (section 8, heading at line 83), present tense: "Classify commands use it only as a last resort, when every remote decision model failed, and only if it is already running with the expected model ... (next release after 14.2.0: TRDD-O93LFMF3)."
- REF SKILL.md:161 (ping row): "in a build that includes it, if the remote call fails or times out, ping may ask the local mlx-decision decider instead".
- Conflict 4: classify.md:552 says "in no release yet"; consumer-guidelines.md:88 says "Classify commands use it" in present tense, with a "next release" note.
- Scope: the detailed text is under `classify ping` only. models-and-settings.md:284 says "the classify decider" and consumer-guidelines.md:88 says "Classify commands". No text lists which classify commands use it.

## d. Size or token limits for one classify input (quoted)

- REF classify.md:491: "The cap value is 1 to 104857600 bytes (`shared-flags.ts`)." and "When the last line alone is over the cap it is refused: `the last line alone is over 100 bytes; raise --max-bytes` (exit 1)."
- REF classify.md:524: "the JSON of `classes` must be at most 8000 characters (`label.ts`)."
- REF classify.md:514: "`propositions` 1 to 64 entries, each `text` not blank and at most 2000 characters" (filter, propositions mode).
- REF classify.md:526: "a context too large for the model window is refused before anything is sent." (no number)
- REF classify.md:535 and requirements-pipeline.md:176: "In `json` mode the items are candidates and 2 to 250 are required"; "The json mode of `classify find` takes at most 250 candidates".
- Help, `--limit` (label, filter, find, rank): `  --limit            [number] Refuse to run on more items than this, a whole number of 1 or more (default 5000).`
- Help, find file mode: `  --chunk            [number] --chunk: file mode, lines per request (default 150, range 1..250)`
- Help, `--chunk_chars` (all classify commands): "Size in characters at which a long text item is split into chunks." (no number given)
- Help, sem-deduplicate: "600s base timeout per call" (REF session-and-llm.md:257). Help, cluster: "tens-of-thousands to low-hundreds-of- thousands of items" (heap-bound).
- Nothing found: a token cap for one classify input. The only token figures are usage counts (REF classify.md:480, 485).

## e. llm-externalizer TRDD cards (trddgrep --design-dir <workspace>/llm-externalizer/design)

Search "classify requirements" (5 matches; <workspace>/3-pillars-tasks-management/reports_dev/cheap-worker/llm-ext-help/trdd-search-requirements-porcelain.txt; default output at trdd-search-requirements.txt cuts titles):
- S5KOOT2S (blocked): classify requirements spec that extracts explicit requirements from a prompt
- 428Y247Y (backburner): classify requirements hybrid command with Jev scoring and free-LLM grouping
- Q2VTMG4P (dev): Skills explain Jev requirement extraction, duplicate check, dedup and update detection. READ whole (title names requirement duplicate check and dedup). Its audit lines, not re-verified:
  - C1 extract: no command; classify extract is a regex-candidate picker; gap card S5KOOT2S.
  - C2 context: only a context string inside --input JSON of filter and label, no flag; gap card WYY3SPDX. A 2026-11-14 line says TRDD-7ZA3EE6Z covers classify filter and the decision on find and compare.
  - C3 duplicate check: classify find (json mode only through --input; the CLI path forces files mode, find.ts:126) or filter with a same-meaning question; no duplicate verdict.
  - C4 dedup: llm sem-deduplicate (LLM, not Jev); llm cluster for large sets.
  - C5 update detection: no command returns duplicate / updated version / new; gap card TRDD-LFTQCFUX; extracting candidate rules from a file is gap TRDD-PN7F00RF.
  - Card line 2026-11-04 13:32: "classify requirements is in no tag yet ... and the installed llm-ext 14.2.0 lacks it".
  - Card line 2026-11-14: "TRDD-WYY3SPDX covers classify label --context, shipped in 3d089c03." trddgrep shows WYY3SPDX as blocked; the two disagree.
- WYY3SPDX (blocked): classify label takes a context flag for earlier messages
- 58CFBQHN (todo): Subcommand help lists --estimate and --preview

Search "sem-deduplicate" (4 matches; <workspace>/3-pillars-tasks-management/reports_dev/cheap-worker/llm-ext-help/trdd-search-dedup-porcelain.txt):
- SYEH38AV (complete, archived): llm sem-deduplicate — semantic deduplication of phrase lists
- Q2VTMG4P (dev): as above
- WB9N5UDV (todo): A repeated scalar flag silently keeps only its last value
- 51JRJ3M6 (backburner): Dry-run preview and estimate ignore the input_file parameter

No other card was opened: their titles do not name requirement-rule deduplication.

## f. Not checked

Review rounds, how each earlier finding was handled:
- Stop review 1 (5 items): (1) clipped lookups: line numbers re-run with grep -n -o, which prints only the matched phrase and its line; (2) quotes against source: checked by script and grep -F, see below; (3) extra files: listed below; (4) stale sentence "No card was opened": replaced in section e, confirmed absent by grep; (5) final message: names the documented command per job.
- Advisor review (6 points): check, extract and decide added (section a, "Checked outside"); porcelain titles and card Q2VTMG4P read (section e); SKILL.md 1-129, session-and-llm.md 1-17 and 295-333, models-and-settings.md 1-24 and scan-and-check.md 132-176 read; the exact requirements-pipeline.md:137 row quoted; conflict 1 marked as cut help text; elephant grep made case-insensitive, models-and-settings.md:284 "classify decider" added to section c.
- Stop review 2 (6 items): (1) lookups re-run with grep -n -o; in earlier greps the displayed content was cut with cut or head, but the line numbers were from grep -n and are unaffected; (2) classify.md:537-565 re-read whole (lines 537-570 shown); section c re-read; no 537-560 text remains; (3) final message reworded as documented-as, and section a headings "not a fit" and "large sets only" reworded; (4) quote check v2: 118 code-font pieces matched, 31 unmatched; 42 quoted pieces matched, 1 unmatched. All unmatched pieces are file names of my saved outputs, my own commands and prose, or artifacts of the check (quote marks paired across code spans). The quotes with straight quote marks inside code spans were confirmed by grep -F: classify.md:491 and classify.md:535, requirements-pipeline.md:176, help files classify-requirements.txt and others (the "Files over this many bytes" line). (5) fastedit edit was used on this report only (restating sections, no project file touched); create was used for the report itself. (6) this list.

Quote check details: every double-quoted or backticked span of this report was matched against the source files (skill folder, help files, card Q2VTMG4P). Quote-check output: <disk>/413657db-7d1d-477f-af9b-2cefe3b30cd3/scratchpad/quote-check-v2.txt

- No llm-ext action run; the installed llm-ext version was not checked. The help shows `--estimate` and `--context`. REF SKILL.md:152 says the installed 14.2.0 lacked `--estimate`; REF classify.md:434 says it lacked `classify requirements`; card Q2VTMG4P (2026-11-04 13:32) says the same for requirements. Which release is installed here is not verified.
- Help not captured: `llm ask` (REF requirements-pipeline.md:79 uses it), `classify ping` (REF only: classify.md:537-565), `rank`, `screen`, `audit`, `review`, `findings`, `test-output`.
- Catalog source not opened: `catalog/requirements.ts`, `label.ts`, `find.ts`, `shared-flags.ts`, and `find.ts:126` as cited by the card. Source-cited limits are as the reference or card states them.
- Relation labels for `classify compare` and `classify verify`: not found in help, REF or card.
- Card Q2VTMG4P audit lines: not re-verified against the code.
- Measured numbers (r1 and r2 probabilities, 0.97, 0.71 and so on) are reference or card claims from their own runs; not re-measured.
- Help descriptions are truncated by the help itself (`...`); full text not checked.
- Card read, a judgment call: step 5 allowed reading one card whose title clearly names requirement-rule deduplication. Card Q2VTMG4P's title names duplicate check, dedup and update detection for requirements, so it was read under that rule. It lives in the llm-externalizer repo, which the task named. Flag it if you disagree.
- Files written: reports_dev/cheap-worker/llm-ext-help/ holds the 11 help outputs, trdd-search-requirements.txt, trdd-search-dedup.txt, and two extra porcelain variants (trdd-search-requirements-porcelain.txt, trdd-search-dedup-porcelain.txt) added to get full card titles. Scratch files in <disk>/413657db-7d1d-477f-af9b-2cefe3b30cd3/scratchpad/: skill-files.txt, skill-hits.txt, relation-hits.txt, elephant-ci.txt, report-diff.txt, quote-check.txt, quote-check-v2.txt.
- scan-and-check.md:138 (codebase duplicate-code check) was read; it is not rule text and is not a candidate.
