---
title: kanbangrep cross-corpus semantics
card: TRDD-QWPRF6EA
plan: design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md (C12, K06)
status: draft
---

# kanbangrep cross-corpus semantics

Decided by the main agent on 2026-11-19 (TRDD-QWPRF6EA, plan card K06). It fixes rule C12, the project grouping and the divergence text. Inputs: the steps 1-2 report `reports/fast-worker/20261119_193924+0100-QWPRF6EA-steps1-2.md` and the research report `reports_dev/fast-worker/20261119_195352+0100-QWPRF6EA-research.md`. The multiscope plan (`design/specs/proposals/20261023-3-pillars-multiscope-workgroup-revision-plan.md`, status DRAFT, not normative) is an input, not an authority.

## 1. Corpus and project

- A corpus is one design directory, deduplicated by the (dev, ino) of the directory (K39).
- A project is one checkout root: the realpath of the directory that holds the `design/` folder. Its corpora are its PROJECT corpus `<root>/design`, its in-tree LOCAL corpus `<root>/.claude/local/design`, and its slug LOCAL corpus `~/.claude/projects/<slug>/design`, attached by forward slug (K35).
- A linked worktree is its own checkout root, so it is its own project. Host-wide discovery excludes it (K38: a root whose `.git` is a file), and a query launched inside it answers its own corpora (D12). The 10 sibling mods-expert-developer checkouts of the step-1 table are 2 main checkouts (`.git` is a directory) and 8 linked worktrees (`.git` is a file), checked on 2026-11-19; K38 excludes the 8.
- Two clones of one remote are two projects. The ids they share are copies across projects.
- Why the checkout root, and not the git common dir or `project-id:`: with K38 in force no verb answers differently under the common dir, because the worktrees it would add to a project are excluded from discovery and from a bare query launched elsewhere. The checkout root needs no git process and no read of `.git` internals, and a corpus needs no PRRD to be grouped. `project-id:` stays a per-card field (`rules/trdd-design-tasks.md`).

## 2. Scope of a bare query (K18)

- Bare: the corpora of the checkout root of the cwd, meaning its PROJECT corpus and its LOCAL corpora. This is what K18's "the current project's corpora" means.
- `--all`: every corpus that host-wide discovery finds (the exclusions of K38 apply).
- Outside any project: exit 2 with trddgrep's no-corpus text (D13).

## 3. Duplicate ids (C12, amended)

- Walk order inside one corpus: the zones `proposals`, `tasks`, `archived`, then the file names sorted by UTF-16 code unit (K30). This is trddgrep's walk (`src/lib/pillar/kinds.ts:233`, `src/lib/pillar/store.ts:153-160`).
- Inside one corpus, every lookup of an id uses the last copy in that walk: `next` and `blocked` (C12), the blocker check inside them, and `show`. An archived copy therefore wins over a tasks or proposals copy in the same corpus.
- Answers are per corpus (K60: "per corpus, equal to readyQueueFrom"). An id that a card refers to resolves as trddgrep resolves it: in the card's own corpus, and in the sibling corpus only when the id is absent there (research report, Q2(b), measured with an in-tree LOCAL corpus beside a PROJECT corpus). No copy is chosen across projects. One id may therefore be `todo` in a project's LOCAL corpus and `complete` in its PROJECT corpus, and each corpus answers with its own copy; section 4 reports the difference.
- `next` and `blocked` show one row per id per corpus, built from the copy the lookup uses. This amends C12's "like the graph". Today trddgrep's `next` lists each copy as its own row while its blocker check uses the last copy, so inside one corpus one id reads as `todo` and as `complete` in the same run (research report, Q2, corpus a1). That split is the trddgrep bug TRDD-I9WKZKLN. K60 (TRDD-XA6YE7IY) already asks for last-wins duplicates, and the oracle `scripts/kanbangrep-oracle.mjs` imports `readyQueueFrom` from the bin/lib bundle (formerly dist/), so the fix reaches the oracle too.
- Listings (`column`, `board`, `counts`, porcelain) show every file (C12, unchanged).
- `get <id>` lists every copy in scope (K59).

## 4. The divergence text

Two copies are the same when their bytes are equal. The digest of TRDD-6DJJBGDH names a copy; it does not decide sameness.

- A verb that reads two or more copies of one id whose bytes are not all equal writes one stderr line per such id, once per run, naming every copy it read. The exit code does not change. Copies whose bytes are all equal give no line. Paths are written as typed (K39).

  `kanbangrep: warning: <ID> has copies that differ: <path>, <path>[, <path>...]`

- `get <ID>` writes one line per copy: `<path> · <root kind> · <digest> · <SAME|DIVERGES>`. The fourth field is SAME on every line when the bytes of all copies in scope are equal, and DIVERGES on every line otherwise; equal digests show which copies match. Porcelain carries the same four fields, TAB-separated.
- This applies rule 3P-CPY-04 of the multiscope plan to reads: a divergence is reported with the paths of the copies, and never resolved silently.

## 5. The 3P-CPY rules (multiscope plan, section 3.3)

| Rule | In kanbangrep |
|---|---|
| 3P-CPY-01, same id is one card | Adopted: copies are one card. Section 3 says which copy each corpus answers with. |
| 3P-CPY-02, known copies | Adopted for reads: the copies seen are those of the corpora in scope (section 2). kanbangrep claims no write. |
| 3P-CPY-03, write all or none | Not applicable: no kanbangrep verb writes a card (plan, verb list at line 189). |
| 3P-CPY-04, divergence is reported | Adopted for reads (section 4). kanbangrep has no lint verb, so there is no `COPY-DIVERGES` finding. |
| 3P-CPY-05, host corpus registry | Discovery reads the registry (plan C7), read-only: its mtime and inode are unchanged after a run (K31). kanbangrep never appends to it. |
| 3P-CPY-06, zone moves per copy | Not applicable: kanbangrep moves no card. |

## 6. Counts and the fixture of K59

- The plan's 22 cross-corpus and 8 within-corpus ids are its 2026-11-05 counts. The step-1 scan of 2026-11-19 gives:
  - 119 cross-corpus ids when every design dir is a corpus;
  - 94 when the worktrees of one repository are grouped: 88 shared by the two mods-expert-developer repositories, and 6 shared by an in-tree LOCAL and a slug LOCAL corpus (in 3 projects);
  - 12 within one corpus: 4 pair a card with a file under `specs/`, which no zone walk reads, and 8 are card pairs (an archived copy beside a tasks or proposals copy), all in LOCAL corpora.
- K38's exclusion was not applied in those counts, so the host-wide count under this doc is not measured.
- K59 tests against a frozen, gitignored fixture copied once from the step-1 table, not against a live snapshot: the live count moved from 22 to 119 in two weeks.

## 7. Cards that build on this doc

Each card gets a dated pointer line naming the done-when wording this doc reads or amends; no box is edited.

- Section 1: K35 TRDD-ATJSCV5U, K39 TRDD-3YGKB88R, K58 TRDD-UWH5O17G.
- Section 2: K18 TRDD-4W211R4V ("the current project's corpora").
- Section 3: K60 TRDD-XA6YE7IY ("equal to readyQueueFrom, with last-wins duplicates"), K63 TRDD-MITBU1HN (groups dedupe by id with the copy of section 3), and the trddgrep fix TRDD-I9WKZKLN, now a prerequisite of K60.
- Sections 3, 4 and 6: K59 TRDD-K2IKSE9G ("on the 22 real cross-corpus ids").
- Section 5: K06 TRDD-F7EU6NKX ("Cross-reference the decision from the multiscope plan"). Its eht is box 3 above: this doc is the cross-reference, and section 5 maps all six 3P-CPY rules of the multiscope plan, so nothing was left unmapped. Recorded 2026-12-04.
