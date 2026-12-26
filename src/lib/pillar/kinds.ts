/**
 * TRDD-L55IYKL4 — what each of the three pillars IS, on disk.
 *
 * The three corpora look alike from a distance and are not. Measured, not assumed
 * (TRDD-L55IYKL4 finding F2):
 *
 *   TRDD  many files across 4 zone dirs   unit = one FILE     id in the FILENAME
 *   SPEC  6 files in design/specs/        unit = one CLAUSE   id in the BODY
 *   PRRD  ONE file, design/requirements/  unit = one BULLET   id in the LINE
 *
 * So the axis they differ on is not "where are the files" — it is **how many
 * records a document yields, and where the id lives**. A descriptor keyed on
 * "zones + filename grammar" fits exactly one of the three; forcing PRRD into
 * "a corpus of one zone holding one file" would be an abstraction over 1.5
 * consumers that Phase 3 would have to tear out.
 *
 * The generalization that fits all three: A CORPUS IS A SET OF DOCUMENTS, AND
 * EACH DOCUMENT YIELDS ONE OR MORE RECORDS. TRDD is the 1:1 case.
 *
 * DECLARATION vs CITATION is a first-class distinction here, not a detail. A spec
 * clause is DECLARED line-anchored in backticks (`` `3P-KAN-06` **name** — … ``)
 * and CITED anywhere in prose. Conflating them is what would make the Phase-4 DAG
 * lint flag the 18 provenance mentions that NPT LXLK7XGX catalogued — a wall of
 * false positives, which is how a linter gets routed around.
 */

import os from 'os'
import path from 'path'
import { corpusIdentity } from '../corpus-identity'
import { groupOf } from './group-folders'
import { userDesignRoot } from './user-design-root'

export type PillarName = 'trdd' | 'prrd' | 'spec'

/**
 * How a document yields records — the ONE axis the three pillars differ on.
 *
 * `per-document` never scans the body, so the TRDD path costs exactly what it
 * costs today. `per-line` scans, but only for the declaration pattern.
 */
export type RecordSource =
  /** One record per document; the id is in the FILENAME. (TRDD) */
  | { mode: 'per-document'; idFromFilename: (fileName: string) => string | null }
  /** N records per document; each DECLARATION line yields one. (PRRD, SPEC) */
  | {
      mode: 'per-line'
      declarationRe: RegExp
      idFromMatch: (m: RegExpExecArray) => string
      /**
       * Declaration-vs-citation discriminator (TRDD-IG1MMYFA). A LINE-LEADING
       * citation (`` `AIO-RULE-01` is the only path. ``) matches `declarationRe`
       * exactly like the real declaration does, so when several lines of ONE
       * document match for the SAME normalized id, only one may yield a record:
       * the first line that ALSO matches this pattern (the bold-named declaration
       * form), else the first matching line. Measured on the live corpus: the
       * bold form wins for `AIO-RULE-01` (:91 over the :328 citation) and
       * `GOV-INV-16` (:2047 over the EARLIER :1387 citation — which is why
       * first-occurrence alone is not enough), and single-occurrence unnamed
       * declarations (`RP-SKILL-MENU-01`) still yield. Absent → every match
       * yields (PRRD keeps duplicates VISIBLE so the lint can report them).
       */
      preferDeclaration?: RegExp
      /**
       * True when a declaration line may end with a metadata block (TRDD-4JWNJQEE: PRRD). WHY a flag and not a hook that
       * calls `splitMeta`: `prrd-meta.ts` imports this file, so a function here that imports it back would be a cycle;
       * a flag keeps the dependency one-way and the record source (store.ts) is the one caller that acts on it.
       */
      hasMetaBlock?: boolean
    }

export interface PillarKind {
  name: PillarName
  /**
   * Noun used in error messages — "no TRDD corpus at …". Callers gate on these
   * strings (the CLIs and their tests), so it is part of the contract, not decor.
   */
  label: string
  /**
   * Where this pillar's corpus root sits UNDER the project's `design/` dir. `''`
   * means `design/` itself.
   *
   * It lives here because two consumers already needed it and one of them had
   * hardcoded its own copy (`scripts/pillars-lint.mjs` carried a
   * `{trdd: designDir, spec: designDir/specs, prrd: designDir/requirements}`
   * literal). A second consumer copying that literal is the moment the two start
   * drifting — and a CLI pointed at the wrong root does not fail, it reports a
   * confident "0 records" about a corpus it never read.
   */
  corpusSubdir: string
  /**
   * Zone subdirectories under the corpus root, in scan order. `''` means the root
   * itself — which is how a zone-less pillar (PRRD) and a flat one (SPEC) fit the
   * same walk without a special case.
   */
  zones: readonly string[]
  /**
   * True when a zone is read with its subfolders (specs, TRDD-CQ13W3P2). TRDDs are not: their folder is their state, and only the zones
   * themselves say one.
   */
  subfolders?: boolean
  /** Is this filename one of this pillar's documents? */
  isDocument(fileName: string): boolean
  source: RecordSource
  /** Canonical id form, for comparison across a citation and a declaration. */
  normalizeId(raw: string): string
  /**
   * The rule NUMBER of a normalized id (`58.2` becomes `58`). Set only where a bare number is a legal id, so a bare
   * number is its own number. WHY (TRDD-YDII4J54): `findRecord` resolves a bare `58` through this, because
   * `normalizeId` keeps the version and an exact compare of `58` never matches `58.2`.
   */
  numberOf?: (normalizedId: string) => string
  /** Matches a CITATION of this pillar's ids anywhere in prose. NOT the declaration. */
  citationRe: RegExp
}

// ── TRDD ─────────────────────────────────────────────────────────────────────

// v2 — TRDD-<YYYYMMDD_HHMMSS±HHMM>-<ID8>-<slug>.md. The timestamp itself may contain
// a `-` (negative GMT offset), so the id is extracted positionally, never by splitting.
//
// THE STAMP SEGMENT IS WRITTEN ONCE. Every pattern that has to recognise a v2 name is
// BUILT from `TRDD_V2_STAMP`: the id-extraction pattern below, the split in
// `splitTrddFilename`, and the "v2-SHAPED but not v2-matching" guard. A second copy of
// the grammar is a second dialect, and its failure mode is a DISAGREEMENT rather than a
// crash: a name the id-extraction pattern accepts and the split pattern does not makes
// the two functions read DIFFERENT cards out of the SAME filename, and the rename path
// trusts them to agree.
const TRDD_V2_STAMP = 'TRDD-\\d{8}_\\d{6}[+-]\\d{4}-'

// GROUP 1 = the stamp segment · GROUP 2 = the id · GROUP 3 = the slug. ONE pattern
// serves BOTH consumers: `trddIdFromFilename` reads the id, `splitTrddFilename` reads
// the prefix (group 1 + group 2 + the separator) and the slug.
const TRDD_V2_FILENAME_RE = new RegExp(`^(${TRDD_V2_STAMP})([A-Za-z0-9]{8})-(.+)\\.md$`)

// The "v2-SHAPED but not v2-matching" guard — the same stamp source, so it cannot drift
// from the pattern above. No `i` flag, deliberately: the v2 name is uppercase, and a
// lowercase `trdd-20260101_…` is not a v2 name (it never was, and making it one would
// hand the v1 branch a stamp to read as an id).
const TRDD_V2_SHAPE_RE = new RegExp(`^${TRDD_V2_STAMP}`)

// v1 — TRDD-<uuid|8hex>-<slug>.md, no timestamp segment. SEVEN of these exist and ALL
// SEVEN carry live frontmatter (measured 2026-10-20 over `design/`); matching only v2
// made every one invisible to the store. Both tails occur, so the uuid remainder is
// optional. A v2 name cannot reach this pattern: its 8 leading digits are followed by
// `_`, never `-`. v2 is tried first regardless.
//
// GROUP 1 = the prefix · GROUP 2 = the id · GROUP 3 = the slug — the same one-source
// shape as the v2 pattern, and for the same reason: `trddIdFromFilename` and
// `splitTrddFilename` must never read different cards out of the same filename.
const TRDD_V1_FILENAME_RE =
  /^(TRDD-([0-9a-f]{8})(?:-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?-)(.+)\.md$/i

/**
 * TRDD-HTWXJ3HD (USER, 2026-11-28, verbatim): "locally scoped TRDD .md files should have the base name ending in
 * _localscope" and "if any of the two conditions are met (in the path or with the suffix) the TRDD is to be treated as
 * local scope". The suffix sits between the slug and `.md`; it is part of the NAME grammar, not of the slug, so the title
 * rename (`splitTrddFilename`) carries it over instead of re-deriving it away.
 */
export const LOCAL_SCOPE_SUFFIX = '_localscope'

/** True when the file's base name ends in `_localscope.md` — the name signal of a LOCAL card (TRDD-HTWXJ3HD). */
export function isLocalScopeName(fileName: string): boolean {
  return path.basename(fileName).endsWith(`${LOCAL_SCOPE_SUFFIX}.md`)
}

/**
 * Split a captured slug tail into the slug proper and the LOCAL suffix (TRDD-HTWXJ3HD). WHY: the filename patterns capture
 * everything between the id and `.md`, so a suffixed card's tail is `<slug>_localscope`; a reader that took that as the
 * slug would re-derive the name from the title on rename and silently DROP the suffix, turning a gitignored card into a
 * tracked one. A tail that IS only the suffix yields an empty slug and the suffix, so a rename still keeps it.
 */
function splitLocalSuffix(tail: string): { slug: string; suffix: string } {
  if (tail.endsWith(LOCAL_SCOPE_SUFFIX)) {
    return { slug: tail.slice(0, -LOCAL_SCOPE_SUFFIX.length), suffix: LOCAL_SCOPE_SUFFIX }
  }
  return { slug: tail, suffix: '' }
}
export function trddIdFromFilename(name: string): string | null {
  // GROUP 2 is the id in both patterns — the identifying groups come first so that
  // ONE pattern can serve the id-extraction AND the split (see `splitTrddFilename`).
  const v2 = name.match(TRDD_V2_FILENAME_RE)
  if (v2) return v2[2].toUpperCase()
  const v1 = name.match(TRDD_V1_FILENAME_RE)
  return v1 ? v1[2].toUpperCase() : null
}

/**
 * The slug a card's TITLE derives into — the ONE derivation, shared by the create path
 * (`lib/trdd-create.ts`, which mints the name) and the rename path (`lib/trdd-store.ts`,
 * which keeps it in step when the title changes). Two copies of this expression are two
 * grammars, and a card minted by one and renamed by the other would carry a filename no
 * reader could derive from its title.
 *
 * The shape is the one the create path has always used: lowercased, every run of
 * non-alphanumerics collapsed to a single dash, no leading or trailing dash, at most 60
 * characters, and `untitled` for a title that carries no alphanumerics at all.
 */
export function trddSlugFromTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'untitled'
}

/**
 * A TRDD filename, split into the part that IDENTIFIES the card and the SLUG TAIL that
 * the title derives.
 *
 * The identifying part is preserved VERBATIM when a card is renamed, and it is not the
 * same shape for a v2 and a v1 name:
 *
 *   v2 — `TRDD-<stamp>-<id8>-<slug>.md`  (the stamp may itself carry a `-`, so the id
 *        is taken POSITIONALLY, never by splitting on a dash)
 *   v1 — `TRDD-<id8>[-<uuid>]-<slug>.md`  (no stamp at all)
 *
 * Only the tail after the last identifying separator is the slug, so renaming a v1-era
 * card keeps its v1-era name SHAPE — the id stays exactly where the id-extraction
 * grammar finds it, and no reader has to learn a second filename dialect.
 *
 * ONE GRAMMAR, ONE SOURCE. The patterns used here are the SAME constants
 * `trddIdFromFilename` uses — `TRDD_V2_FILENAME_RE` and `TRDD_V1_FILENAME_RE` — not
 * look-alike copies of them. Two copies of a filename grammar are two dialects, and
 * the failure mode is not a crash but a DISAGREEMENT: a name the id-extraction pattern
 * accepts and the split pattern does not (or the reverse) makes the two functions read
 * DIFFERENT cards out of the SAME filename. The rename path depends on them AGREEING —
 * it derives the card's new name from the split and relies on the id-extraction to keep
 * the card reachable — so a divergence renames a card out from under its own id, and a
 * card whose id segment is wrong is unreachable by every id-based query while still
 * being on disk. The one pattern that is NOT shared — the "v2-SHAPED but not
 * v2-matching" guard — is built from the same `TRDD_V2_STAMP` source string, so it
 * cannot drift either.
 *
 * A v2-SHAPED NAME IS NEVER CLAIMED BY THE v1 BRANCH. `TRDD-20260101_120000+0200-…`
 * begins with eight hex digits, so the v1 pattern would read `20260101` as an id and
 * the rest as the slug — and a rename built on that would DESTROY the stamp and the
 * real id. The v2 pattern is tried first and matches every well-formed v2 name, so this
 * is a guard against a MALFORMED v2 name, not against the normal case: such a name is
 * REFUSED (null) rather than mangled, because a card whose id segment is wrong is
 * unreachable by every id-based query while still being on disk.
 *
 * THE LOCAL SUFFIX IS NOT THE SLUG (TRDD-HTWXJ3HD): `slug` excludes a trailing `_localscope` and `suffix` carries it (empty
 * for a name without it), so the rename path writes `${prefix}${slug}${suffix}.md` and a title change never drops it.
 *
 * Returns null for a name that is not a TRDD filename at all — a shape no card can
 * carry, since the store only ever resolves cards through this same grammar.
 */
export function splitTrddFilename(name: string): { prefix: string; slug: string; suffix: string } | null {
  const v2 = name.match(TRDD_V2_FILENAME_RE)
  // The v2 prefix is RECONSTRUCTED from the captured groups (stamp + id + the
  // separator) rather than captured as one: the layout the pattern enforces makes the
  // two the same string, so nothing is lost, and the pattern stays the single source.
  if (v2) return { prefix: v2[1] + v2[2] + '-', ...splitLocalSuffix(v2[3]) }
  // v2-SHAPED but not v2-matching (a malformed id segment): refuse rather than let the
  // v1 branch read the stamp as the id.
  if (TRDD_V2_SHAPE_RE.test(name)) return null
  const v1 = name.match(TRDD_V1_FILENAME_RE)
  if (v1) return { prefix: v1[1], ...splitLocalSuffix(v1[3]) }
  return null
}

// The typed zone tuple lives HERE so `TRDD_KIND.zones` and the `TrddZone` union
// cannot drift apart; `lib/trdd-store.ts` re-exports both as its public API.
//
// `refused` is DELIBERATELY NOT a zone (owner ruling 2026-09-24, quoted in full on
// TRDD-MQE5D28T): "i only asked for refused to be a metadata, not a folder … i would
// prefer to not have a refusal folder." A refused proposal stays IN `proposals/` —
// editable, and re-proposable — it is a COLUMN VALUE only. See `expectedZone` in
// `lib/trdd-vocabulary.ts` for where `column: refused` resolves to.
export type TrddZone = 'proposals' | 'tasks' | 'archived'
export const TRDD_ZONES: readonly TrddZone[] = ['proposals', 'tasks', 'archived']

export const TRDD_KIND: PillarKind = {
  name: 'trdd',
  label: 'TRDD',
  // The zone dirs sit directly under `design/`, so the corpus root IS the design dir.
  corpusSubdir: '',
  zones: TRDD_ZONES,
  isDocument: (n) => n.endsWith('.md') && trddIdFromFilename(n) !== null,
  source: { mode: 'per-document', idFromFilename: trddIdFromFilename },
  normalizeId: (raw) => raw.trim().replace(/^TRDD-/i, '').toUpperCase(),
  citationRe: /\bTRDD-([A-Z0-9]{8})\b/g,
}

// ── SPEC ─────────────────────────────────────────────────────────────────────

// A clause is DECLARED line-anchored in backticks: `3P-KAN-06` **name** — prose.
//
// GRAMMAR RE-DERIVED FROM A FULL-CORPUS MEASUREMENT (TRDD-IG1MMYFA, 2026-08-15 — every
// line-leading backtick token across design/specs/*.md inventoried and classified; the
// previous `{2,4}-{2,8}-\d{2}` shape was measured on ONE file and under-matched 44 live
// clauses). Families measured: `3P-XXX-NN` `AIO-XXXX-NN` `GOV-XXX-NN` `STS-XXX-NN`
// (three segments) · `TERM-NN` `COMM-NN` `TITLES-NN` `PERM-NN` `OVERVIEW-NN` `BND-NN`
// (two segments) · `RP-SKILL-MENU-NN` (four) · `RP-ASSISTANT-NN` (9-char middle) ·
// `STS-R0.1`-style (dotted tail) · `RP-TOML-SHAPE` (word tail, no digits). The covering
// shape: ALL-CAPS dash-joined segments — first segment 2+ alnum, one or more further
// segments (dots allowed past the first).
//
// DELIBERATELY EXCLUDED, both measured in the same inventory: single-segment dotted
// governance-rule ids (`R17.1`, `G1.1`, `R41.enf-token`) — those are GOVERNANCE-RULES.md's
// namespace, CITED by governance-spec, not declared as spec clauses (no dash → no match);
// and template meta-tokens (`STS-<FAMILY>-NN` — the `<` breaks the segment class).
const SPEC_DECLARATION_RE = /^`([A-Z0-9]{2,}(?:-[A-Z0-9.]{1,10})+)`/

export const SPEC_KIND: PillarKind = {
  name: 'spec',
  label: 'spec',
  corpusSubdir: 'specs',
  zones: ['', 'proposals', 'archived'],
  // A spec in several parts stands in a folder of its own. Passed over without a word, it was in no list, no search and no lint, and could
  // not be edited with the tool (TRDD-CQ13W3P2).
  subfolders: true,
  isDocument: (n) => n.endsWith('.md') && n !== 'README.md',
  source: {
    mode: 'per-line',
    declarationRe: SPEC_DECLARATION_RE,
    idFromMatch: (m) => m[1].toUpperCase(),
    // The bold-named form `` `ID` **name** `` wins over a line-leading citation of the
    // same id; else first occurrence. See the RecordSource field's doc for the measured
    // cases that force exactly this rule.
    preferDeclaration: /^`[^`]+` \*\*/,
  },
  normalizeId: (raw) => raw.trim().toUpperCase(),
  // NOT widened alongside the declaration grammar, deliberately: the generic all-caps
  // dashed shape as a PROSE-WIDE citation matcher would claim `UTF-8`-class tokens and
  // flood the DAG lint with unresolvable "citations". Widening this is TRDD-IG1MMYFA's
  // open tail — it needs its own before/after `specgrep lint` diff, not a ride-along.
  citationRe: /\b([A-Z0-9]{2,4}-[A-Z]{2,8}-\d{2})\b/g,
}

// ── PRRD ─────────────────────────────────────────────────────────────────────

// One file, and its records are bullet lines: `- **G1.2** — prose`. Verified against
// two real PRRDs in sibling repos (this repo has none yet — which is precisely why
// the shape had to be checked somewhere it exists rather than imagined).
//
// The number is globally unique across G and S; promote/demote flips ONLY the letter.
// So the canonical id is the NUMBER — `normalizeId` drops the letter, which is what
// makes a citation by number resolve regardless of the tier it currently sits in.
// WHY exported (TRDD-4JWNJQEE C2): `ruleData` (prrd-meta.ts) reads the id parts and the wording through THIS pattern, so the
// rules-as-data output cannot describe a rule line a second way.
export const PRRD_DECLARATION_RE = /^\s*-\s+\*\*([GS])(\d+\.\d+)\*\*/

// WHY one constant (TRDD-4JWNJQEE C2): `prrdgrep add` writes `- **<id>** — <text>` and `--json` cuts that same dash from the
// wording, so the character that separates an id from its text has ONE source. The pattern above stops at the closing `**`
// and says nothing about what follows, which is why the dash could not be read from it.
export const PRRD_RULE_DASH = '—'

// TRDD-4JWNJQEE — the PRRD metadata block: `- **S2.1** — rule text {implemented:false, created:2026-11-18T00:24:05+0100}`.
// The block is the LAST thing on the declaration line, after at least one space: `{`, one ENTRY, then zero or more
// (a comma, optional spaces, an ENTRY), `}`, optional trailing whitespace (the `\r` of a CRLF line included). An ENTRY is
// KEY `:` VALUE; KEY is lowercase kebab-case, VALUE is one or more characters that are not whitespace, comma or brace
// (so a colon and a plus sign fit an ISO date). The parser never guesses: a trailing group that fails this exact shape
// is rule text for the parser, and a finding for lint when it holds a `key:` pair (PRRD_META_KEY_PAIR_RE).
// WHY one KEY source string: the tail pattern and the key-pair check must agree on what a key is, so they are built
// from the same pieces and cannot drift.
const PRRD_META_KEY = '[a-z][a-z0-9-]*'
const PRRD_META_VALUE = '[^\\s,{}]+'
const PRRD_META_ENTRY = `${PRRD_META_KEY}:${PRRD_META_VALUE}`
// TRDD-4JWNJQEE: whole-string forms of the same two pieces, for `prrdgrep set`, which takes a key and a value from the
// command line. WHY built from the same strings: a key or value `set` accepts must be one the tail pattern reads back,
// or the line it writes would not be a block.
export const PRRD_META_KEY_RE = new RegExp(`^${PRRD_META_KEY}$`)
export const PRRD_META_VALUE_RE = new RegExp(`^${PRRD_META_VALUE}$`)
// WHY TRDD-TSDMKH76: the leading `[ \t]+` used to restart at every blank of a long run with no `{` after it, and each restart
// scanned to the end of that run, so a line of 100,000 blanks took 15.6 s (quadratic). The `(?<![ \t])` lookbehind lets a match
// begin only at the first blank of a run; the old pattern's leftmost match already began there, so the result is unchanged.
// CPV 5.23.2 still reports REGEX_DOS on this line: a false positive (TRDD-FUPWC09X). Do not rewrite the pattern to satisfy it.
export const PRRD_META_TAIL_RE = new RegExp(`(?<![ \\t])[ \\t]+\\{(${PRRD_META_ENTRY}(?:, *${PRRD_META_ENTRY})*)\\}\\s*$`)
/** Any brace group that ends the line, well-formed or not; group 1 is its inside. */
export const PRRD_META_TRAILING_GROUP_RE = /\{([^{}]*)\}\s*$/
/** A `key:` pair inside a brace group — what separates a malformed block from prose such as `{x}`. */
export const PRRD_META_KEY_PAIR_RE = new RegExp(`(?:^|[\\s,])${PRRD_META_KEY}:`)
/** Keys that take only `true` or `false`. Any other key is accepted with any value (the key set is open). */
export const PRRD_META_BOOLEAN_KEYS: readonly string[] = ['converted-to-trdd', 'need-specs', 'specs-written', 'implemented']
/** Keys that take an ISO 8601 datetime with the local offset (`YYYY-MM-DDTHH:MM:SS+HHMM`) and a real calendar date. */
export const PRRD_META_DATE_KEYS: readonly string[] = ['created', 'updated']

// WHY one constant (TRDD-4JWNJQEE increment D): the double-add guard of `prrdgrep add` keys on the entry that names the draft a rule
// was converted from, and the converter writes that same entry through `add --meta`. Two spellings of the key (here and in the
// mod) would make the guard silently miss every rule the other one wrote. The name waits for the USER (question U8 of TRDD-WYTB5TM5).
export const PRRD_META_SOURCE_KEY = 'source-draft'

/**
 * The PRRD's one document name. WHY a constant (TRDD-H4MWHRP0): `isDocument`, `prrdgrep add` (which
 * targets the document by name, so a PRRD with no rules is still addressable) and `prrdgrep init`
 * (which creates it) must agree on it; three literals could drift.
 */
export const PRRD_DOCUMENT_NAME = 'PRRD.md'

/**
 * The canonical tier headings of the PRRD anatomy (prrd-design-rules reference, "File anatomy"), GOLDEN
 * before SILVER. WHY exported (TRDD-H4MWHRP0): `init` writes them and `add` creates a missing one; a
 * heading `init` wrote that `add` then failed to recognise would put the first rule in a duplicate section.
 * WHY this wording (TRDD-IAS6HK53): it says what the shipped PRRD rule says. "Immutable to any agent" was wrong,
 * because an agent changes a golden rule when the USER asks.
 */
export const PRRD_TIER_HEADING = {
  golden: "## 🥇 GOLDEN — orders of the USER, changed only on the USER's order",
  silver: '## 🥈 SILVER — safeguards derived by the main agent, which may revise them',
} as const

/** The headings `init` wrote before TRDD-IAS6HK53. Every PRRD made until then carries them, so every reader accepts them. */
export const PRRD_EARLIER_TIER_HEADING = {
  golden: '## 🥇 GOLDEN — set by the USER (immutable to any agent)',
  silver: '## 🥈 SILVER — revisable without USER approval',
} as const

/**
 * The tier a PRRD line opens, or null. WHY one predicate (TRDD-N5I3BT2M): `add` placed a rule under any `## ` heading
 * that names GOLDEN or SILVER while lint knew only the two constants, so a hand-written heading gave `add` a section and
 * lint none. The first of the two words names the tier, so a SILVER heading may mention golden rules. The caller skips
 * the lines of a fenced code block (fencedLineMask): a quoted heading is text.
 */
export function prrdTierOfHeading(line: string): 'golden' | 'silver' | null {
  if (!/^##\s/.test(line)) return null
  const word = /GOLDEN|SILVER/i.exec(line)?.[0].toUpperCase()
  return word === 'GOLDEN' ? 'golden' : word === 'SILVER' ? 'silver' : null
}

export const PRRD_KIND: PillarKind = {
  name: 'prrd',
  label: 'PRRD',
  corpusSubdir: 'requirements',
  zones: [''],
  isDocument: (n) => n === PRRD_DOCUMENT_NAME,
  source: {
    mode: 'per-line',
    declarationRe: PRRD_DECLARATION_RE,
    // Keep the letter in the record id so a reader can see the tier; comparison
    // goes through normalizeId, which drops it.
    idFromMatch: (m) => `${m[1]}${m[2]}`,
    hasMetaBlock: true,
  },
  normalizeId: (raw) => raw.trim().replace(/^PRRD\s+/i, '').replace(/^[GS]/i, ''),
  // WHY (TRDD-YDII4J54): the number is the part before the dot, so a bare rule number (`58`) names the rule of that number
  // at its current version, whatever the version is.
  numberOf: (id) => id.split('.')[0],
  citationRe: /\bPRRD\s+([GS]\d+(?:\.\d+)?)\b/g,
}

/**
 * The design/ directory basename, and the one place `cwd + "/design"` is computed.
 *
 * Measured: seven call sites independently re-derived this default —
 * lib/pillar/cli.ts, lib/trdd-store.ts, scripts/pillars-lint.mjs, scripts/trdd-doctor.mjs,
 * scripts/trdd-watchdog.mjs, scripts/gen-trdd-fixture.mjs, and scripts/pillar-cli (bash,
 * cannot import this — its literal carries a comment pointing back here). Seven places
 * that must agree about one fact could disagree silently; this is the one source of truth.
 */
export const DESIGN_DIRNAME = 'design'

/** `<cwd>/design`, absolute. The default every CLI/script falls back to when no
 *  `--design-dir` was given. */
export function defaultDesignDirFor(cwd: string = process.cwd()): string {
  return path.join(cwd, DESIGN_DIRNAME)
}

/**
 * The three corpus scopes. The PATH is authoritative; a card's `scope:` field is a
 * lint target when the two disagree (ai-maestro#163).
 */
export type CorpusScope = 'project' | 'local' | 'user'

/**
 * This pillar's corpus root, given a `design/` dir.
 *
 * The ONE place the mapping lives. Every caller that resolves a pillar root — the
 * CLIs, the cross-pillar lint — goes through here, so a project that reorganises
 * `design/` changes one line rather than N literals that agree until they don't.
 *
 * project (default) — byte-identical to the pre-scope behaviour: designDir joined
 * with the kind's subdir, nothing else.
 *
 * local — <project-root>/.claude/local/design/<subdir> (gitignored, ai-maestro#163),
 * deriving project-root as designDir's parent, so every caller keeps passing the same
 * designDir it already computes for project scope.
 *
 * user — resolves like project. When the caller has already named the corpus there is
 * no group to look up, and refusing on that ground was a layering defect that made a
 * valid scope unreachable by the tools that must write it. WHO may use a given group
 * is access control, one layer up (ai-maestro#164).
 *
 * NOTE ON A GUARD THAT WAS HERE AND IS DELIBERATELY GONE. A version of this function
 * threw when a user-scope request resolved onto a non-user path. It was correct and it
 * was unreachable: the throw fires on a scope->path call, no caller passes 'user', and
 * the work that will create such callers has not landed. Its docstring was wrong three
 * times running, in the same direction, which is evidence of an unsettled contract
 * rather than a careless author — the shape of a user corpus is a decision that belongs
 * with groups (ai-maestro#164), not ahead of them. User scope is classified by identity
 * against userDesignRoot() in scopeOfDesignDir, not by a path-segment shape.
 * Re-introduce the throw in the commit that adds the first real `scope: 'user'` caller,
 * where it can be tested against a path something reaches.
 */
export function corpusRootFor(designDir: string, kind: PillarKind, scope: CorpusScope = 'project'): string {
  const base = scope === 'local' ? path.join(path.dirname(designDir), '.claude', 'local', 'design') : designDir
  return path.join(base, kind.corpusSubdir)
}


/**
 * The PROJECT design dir a LOCAL design dir sits beside, or null — the inverse of
 * corpusRootFor's local branch, kept beside it so the two layouts cannot drift (TRDD-PFLTAJEM).
 *
 * WHY: the TRDD rule lets a LOCAL card cite a PROJECT card in npt/eht (never the reverse),
 * so the graph and the move gate need the PROJECT root a LOCAL root may look into. Null for
 * anything that is not LOCAL (a PROJECT root never looks into LOCAL; USER gets no fallback)
 * and for a LOCAL layout with no derivable project root (the slug dir
 * <home>/.claude/projects/<slug>/design): the candidate is accepted only when corpusRootFor
 * maps it back onto this very dir, so no path shape is guessed.
 */
export function projectDesignDirForLocal(designDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home?: string): string | null {
  if (scopeOfDesignDir(designDir, env, home) !== 'local') return null
  const local = path.resolve(designDir)
  const candidate = defaultDesignDirFor(path.dirname(path.dirname(path.dirname(local))))
  return path.resolve(corpusRootFor(candidate, TRDD_KIND, 'local')) === local ? candidate : null
}


/**
 * Which scope does this design dir denote?
 *
 * The NEAR-inverse of corpusRootFor, and the gap is load-bearing: corpusRootFor is
 * NOT injective on the path. It maps '/repo/design' to a project root OR a local root
 * depending on the SCOPE ARGUMENT, so no function of the path alone can undo it in
 * general. What this classifies is a path that is ALREADY a resolved corpus root,
 * which is what the CLI passes — it resolves an explicit --design-dir, or defaults to
 * <cwd>/design, before any call reaches here. Handing it a project design dir and
 * expecting 'local' back is a category error.
 *
 * THREE LOCAL SIGNALS now (TRDD-HTWXJ3HD, USER 2026-11-28: either condition suffices): the two LOCAL ROOT layouts below, OR a
 * file name ending in _localscope.md (tested first, so it wins over every path check; it only fires on a card FILE path,
 * which is what trdd-doctor passes, never on a bare corpus root).
 *
 * TWO LOCAL LAYOUTS are recognised, and this is not future-proofing. LOCAL cards live in
 * <home>/.claude/projects/<slug>/design (the real root, holding all 22 local cards on this host today). The in-tree
 * <project-root>/.claude/local/design branch (ai-maestro#163) is kept until card TRDD-SQG3WBX8 removes it. Recognising
 * only the first would classify every existing local card as 'project' — writing the precise false claim this
 * function exists to prevent, across the entire population rather than at the edges.
 *
 * USER is classified by IDENTITY, first: the path equals (or lies inside) the root
 * userDesignRoot() resolves (PILLARS_USER_DESIGN_DIR, else <home>/.claude/3-pillars/design; env and home are
 * read there, not here). WHY identity: the real USER root has no path-segment shape. The old
 * 'cross-projects-coordination' segment convention never matched it, so every
 * 'scope: user' card in the real root classified 'project' and the
 * SCOPE-CONTRADICTS-PATH lint flagged it (ai-maestro plan defect b).
 *
 * The folder of an agent group is of USER scope too (the owner, GitHub issue 22), by the one path the owner gave it (group-folders.ts).
 *
 * Containment edge: a path below the USER root counts as user only when the relative
 * path holds NO 'design' segment, so a corpus nested under it (<userRoot>/sub/design)
 * keeps its own classification. A card FILE path under the root (trdd-doctor passes
 * one) is user.
 *
 * 'project' is the FALLBACK, deliberately, and it cannot be otherwise: project scope
 * has no distinguishing shape. It is the COMPLEMENT of the other two, and the rule
 * states that an absent scope means project. So this cannot 'fail closed' on an
 * unrecognised path without inverting the model. That asymmetry is exactly why the
 * lint matters more than the writer: a field derived from the path and never compared
 * against it carries no information at all.
 */
export function scopeOfDesignDir(designDir: string, env: Partial<NodeJS.ProcessEnv> = process.env, home?: string): CorpusScope {
  // TRDD-HTWXJ3HD (USER, 2026-11-28): a card FILE whose name ends in _localscope.md is LOCAL wherever it lies, so this is
  // the FIRST test, before the user and path checks: a suffixed card in a project corpus (or under the USER root) is local,
  // not project. trdd-doctor passes card file paths (trdd-doctor.ts), which is how the per-card verdict reaches the lint.
  if (isLocalScopeName(designDir)) return 'local'
  // ONE normalisation, HERE, because every caller persists this verdict. The classifier
  // was deliberately pure while its answer was computed and discarded; it now feeds both
  // the mint and the doctor's repair path, and two callers normalising differently is
  // not a risk of a bug, it IS one: the same card would classify 'local' through a
  // realpathed root and 'project' through a raw file path. The identity helper falls
  // back to the resolved path when the target does not exist, so a first mint into a
  // fresh corpus still works.
  const real = corpusIdentity(designDir)
  // Tested BEFORE the two local layouts: the USER root may sit under a path that also
  // contains .claude/..., and user must win. Containment (not just equality) because
  // trdd-doctor passes a CARD FILE path, not a root.
  // The default USER index home <home>/.claude/3-pillars/design is user with or without the override (DD3). Without
  // this second root, that folder fell through to 'project' and got a PROJECT index and a .gitignore whenever
  // PILLARS_USER_DESIGN_DIR was set.
  const userRoots = [userDesignRoot(env, home), path.join(home ?? os.homedir(), '.claude', '3-pillars', 'design')]
  const isUser = userRoots.some((root) => {
    const rel = path.relative(corpusIdentity(root), real)
    return rel === '' || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel) && !rel.split(path.sep).includes('design'))
  })
  if (isUser || groupOf(designDir, home) !== null) return 'user'
  // A 'design' segment below the root means a corpus nested under it (<userRoot>/sub/design):
  // that is its own corpus and is classified on its own shape, not swallowed as user.
  // Not startsWith('..'): a directory literally named '..foo' inside the USER root is legitimate (same rule as design-root.ts).
  const segs = real.split(path.sep)
  for (let i = 0; i + 3 <= segs.length; i++) {
    if (segs[i] === '.claude' && segs[i + 1] === 'local' && segs[i + 2] === 'design') return 'local'
    if (segs[i] === '.claude' && segs[i + 1] === 'projects' && segs[i + 3] === 'design') return 'local'
  }
  return 'project'
}
