/**
 * TRDD-D7KVF4HQ — the shared WRITE seam for the three pillar corpora.
 *
 * `lib/pillar/store.ts` is the shared READ seam (0 write calls, by construction).
 * This is its mirror: every mutation to a TRDD, PRRD or SPEC document goes through
 * `replaceAtLines` here, so `trddgrep` / `prrdgrep` / `specgrep` cannot drift into
 * three different concurrency stories.
 *
 * THE PRIMITIVE (USER-specified): `AT LINE N REPLACE X WITH Y`. If X is not present
 * at line N, the file changed since the caller read it and the command is BLOCKED.
 *
 * WHY LINE-ANCHORED rather than the harness Edit tool's file-wide unique match: a
 * caller that read line 14 and edits line 14 is asserting something a whole-file
 * match cannot express — that ITS VIEW OF THAT SPECIFIC LINE is current. A
 * unique-match edit silently SUCCEEDS when the content moved to another line, which
 * for pillar frontmatter is exactly wrong: `column:` legitimately appears again
 * inside fenced examples in the body, so "the only occurrence" is not a safe anchor.
 *
 * WHY THIS EXISTS AT ALL: design folders are symlinked between agents working the
 * same project, so N agents in N processes edit one corpus. Nothing here was
 * serialised before — `grep withLock lib/trdd-store.ts` was empty.
 *
 * WHY NOT `lib/file-lock.ts::withLock`: it is a PROCESS-LOCAL Map+Set mutex and its
 * own header says so (REG-MIN-05, "NO protection against … CLI utilities directly
 * importing registry modules while a dev/prod server is running"). Against N
 * processes it is inert — a lock that is correct, tested, and protects nothing.
 * `withJsonLock` is the cross-process one: a lock DIRECTORY at `${file}.lock` taken
 * with `mkdir(recursive:false)`, which Python's `os.mkdir` can also take. That
 * cross-language property is what makes the janitor's `prrd-edit.py` fixable rather
 * than fatal once `prrdgrep` ships — but only if it uses the SAME path and the SAME
 * mechanism. Two different suffixes, or O_EXCL vs mkdir, are two locks that exclude
 * each other nowhere (`src/lib/json-io.ts`'s THE GATE block, lock-path paragraph, records that exact case).
 */
import fsSync from 'fs'
import cryptoSync from 'crypto'
import { readFile, rename, unlink, stat, open } from 'fs/promises'
import { basename, dirname, join, resolve } from 'path'
import { withJsonLock, type JsonLockOpts } from '../json-io'
import type { PillarKind, PillarName } from './kinds'
import { classedError } from './finish'

/**
 * The exclusion key for one document — **derived from its IDENTITY, never its
 * current path**.
 *
 * This is not a style choice, it is the difference between a lock and a decoration.
 * A TRDD lifecycle transition MOVES the file (`git mv proposals/X.md tasks/X.md`)
 * and then edits it at the new path. A lock keyed on the path would be taken on
 * `proposals/X.md` by one writer and on `tasks/X.md` by another, and those two
 * writers would exclude each other NOWHERE while both appearing correctly locked —
 * the same "two paths, two locks, no exclusion" failure that `src/lib/json-io.ts`'s THE GATE block
 * states against O_EXCL-vs-mkdir.
 *
 * So every operation on a document — a CLI line-edit, a route's field edit, a zone
 * move — must pass the SAME key, and the only thing stable across a move is the id.
 *
 * The lock directory lands beside the corpus root rather than beside the document,
 * for the same reason: a lockdir inside `proposals/` would be orphaned by the very
 * `git mv` it is meant to serialise, and would additionally be walked by
 * `listDocuments`.
 */
export function documentLockKey(corpusRoot: string, kind: PillarName, id: string): string {
  return join(corpusRoot, `.${kind}-lock-${id}`)
}

/**
 * The lock key for the DOCUMENT a given record lives in — **use this from a CLI, not
 * `documentLockKey` directly.**
 *
 * `documentLockKey(root, kind, id)` takes a RECORD id, and that is the right key only
 * where id↔document is 1:1. That is TRDD and nothing else. Measured, from
 * `lib/pillar/kinds.ts`'s own header:
 *
 *   TRDD  one FILE per record   → id ↔ document is 1:1
 *   SPEC  N CLAUSES per file    → N ids share one document
 *   PRRD  N BULLETS in ONE file → EVERY id shares one document
 *
 * So keying a PRRD edit on its bullet id would hand two writers of the SAME file two
 * DIFFERENT lock directories: both acquire instantly, both read, both write, and the
 * second silently discards the first. The CAS would catch it only when the two edits
 * touch the same LINE — which is exactly the case a lock is least needed for. A lock
 * that excludes nothing while looking correct is worse than no lock, because it stops
 * anyone asking whether the file is protected (`src/lib/json-io.ts`'s THE GATE block requires every participating writer of the same file
 * to take its one lock, which rules out the other direction of the same failure: two mechanisms, one path, zero exclusion).
 *
 * The key is therefore whatever survives a zone move for THAT pillar: the id for a
 * per-document pillar, the file's BASENAME for a per-line one. SPEC's zones are
 * `['', 'proposals', 'archived']`, so a spec really can move — and `governance-spec.md`
 * is the same document in either zone.
 */
export function documentLockKeyFor(
  corpusRoot: string,
  kind: PillarKind,
  rec: { id: string; filePath: string },
): string {
  const documentId =
    kind.source.mode === 'per-document' ? kind.normalizeId(rec.id) : basename(rec.filePath)
  return documentLockKey(corpusRoot, kind.name, documentId)
}

/**
 * The mode atomicWrite copies onto its temp, from the object it stats.
 *
 * WHY this is its own exported function (TRDD-16CBMUZU): the mode must come from a REGULAR file.
 * stat() also succeeds on a directory, a FIFO and a device, and a mode read from one of those is
 * meaningless for the regular file that replace-or-create would install at that path. Kept pure and
 * separate because the end-to-end outcome is IDENTICAL with and without the rule on this platform
 * (measured: rename fails EISDIR either way), so a suite over the writers alone cannot tell a fixed
 * writer from a broken one.
 */
export function resolveExistingMode(st: { isFile(): boolean; mode: number }): number {
  return st.isFile() ? st.mode & 0o7777 : 0o644
}
/** One `AT LINE N REPLACE X WITH Y` instruction. `line` is 1-based, as a reader sees it. */
export interface LineEdit {
  /** 1-based line number from the caller's read. */
  line: number
  /** The exact original text the caller believes is at that line. */
  expect: string
  /** What to put in its place. */
  replace: string
  /** TRDD-A9097GP5: caller text edits compare the whole line so no unread prefix or suffix survives. */
  wholeLine?: boolean
  /**
   * The BLANK comparand (ai-maestro#183): the line at `line` must carry NO CONTENT.
   *
   * A blank line has no text, so the only TEXT comparand that can match one is the
   * empty one — and that is exactly the comparand `replaceAtLines` refuses, because an
   * empty comparand matches every line and would defeat the staleness check. This flag
   * names the OTHER comparand, whose predicate is `line.trim() === ''`: it matches ONLY
   * lines with no content, so the staleness check can still block, and it blocks
   * whenever the line is NOT blank.
   *
   * It is a COMPARAND, not an operation: `replace` still says what the line becomes,
   * and an EMPTY `replace` REMOVES the line.
   */
  expectBlank?: boolean
  /**
   * DERIVED edits only (`deriveEdits`, TRDD-IU6HDHQY): this edit does not take a line of its own, it is applied AFTER the caller's edit
   * of the SAME line, to the text that edit produced. `expect` must then occur in that text, and is checked against it, not against
   * the file. WHY: a hook that must change a line the caller is already changing (a rule's `updated` stamp, moved when the caller
   * raises its version) cannot be a second edit of that line — two edits of one line are refused for their order-dependent result —
   * and cannot rewrite the caller's edit either, which would drop that edit's staleness check on the text the caller read.
   * Only `replaceAtLines` honours it; `insertLines` refuses a folded edit.
   */
  fold?: boolean
}

/**
 * The BLOCK. Thrown when `expect` is not present at `line` — i.e. the document
 * changed between the caller's read and its write.
 *
 * The message is the USER-specified one and is part of the contract: the CLIs and
 * their tests gate on it, so it is not decoration.
 */
export class StaleDocumentError extends Error {
  readonly errorClass = 'STALE'
  constructor(
    public readonly path: string,
    public readonly line: number,
    public readonly expected: string,
    public readonly actual: string | undefined,
    /**
     * WHICH comparand was used (ai-maestro#183). `text` is the ordinary case: the line
     * must CONTAIN `expected`. `blank` is the blank comparand: the line must carry NO
     * CONTENT.
     *
     * WHY IT IS NAMED AND NOT INFERRED: the two comparands both print as
     * `expected to contain: ""` — the empty string is the only text a blank line can
     * match — so a reader could not tell a "the line is not blank" refusal from the
     * ordinary empty-comparand case, and would read the former as the empty-`--expect`
     * guard firing. The card that raised this records the misleading message as part of
     * the defect.
     */
    public readonly comparand: 'text' | 'blank' | 'line' = 'text',
  ) {
    super(
      'The content of the TRDD/PRRD/SPEC file changed since your command was enqueued. ' +
        'Please reread the file first.' +
        `\n  file: ${path}` +
        (comparand === 'blank'
          ? `\n  line ${line} expected to be BLANK`
          : comparand === 'line'
            ? `\n  line ${line} expected whole line: ${JSON.stringify(expected)}`
            : `\n  line ${line} expected to contain: ${JSON.stringify(expected)}`) +
        `\n  line ${line} actually reads:      ${actual === undefined ? '<past end of file>' : JSON.stringify(actual)}`,
    )
    this.name = 'StaleDocumentError'
  }
}

/** Options for `replaceAtLines`: the lock windows, plus the identity key. */
export interface ReplaceOpts extends JsonLockOpts {
  /**
   * The exclusion key, from `documentLockKey`. Omit ONLY for a document that
   * cannot move; a pillar caller that omits it around a zone transition is not
   * locked against a peer that used the other path.
   */
  lockKey?: string
  /**
   * Edits DERIVED from the bytes read inside the lock (TRDD-76GAIRQV), merged into the
   * caller's batch BEFORE PASS 1. This is how `trddgrep edit` bumps `updated:` (TRDD
   * rule 7): the bump rides the same read, the same staleness check, the same pre-write
   * gate and the ONE atomic write as the caller's own edits, so it can never be a second
   * read-modify-write racing a peer, and a refused batch leaves `updated:` untouched too.
   * The hook must not target a line the caller already targets; one that does is refused.
   */
  deriveEdits?: (ctx: { lines: readonly string[]; edits: readonly LineEdit[] }) => LineEdit[]
  /**
   * Pre-write veto (TRDD-2R34M8FA) — runs INSIDE the lock, after the staleness
   * CAS, on the exact lines the write would persist. Throwing refuses the whole
   * batch with the file untouched. This is where a pillar's grammar gate lives
   * (`lib/pillar/edit-guard.ts`): validating outside the lock would check a
   * snapshot a peer could have replaced between the read and the acquire — the
   * same TOCTOU window the lock itself exists to close.
   */
  preWriteCheck?: (ctx: {
    prevLines: readonly string[]
    nextLines: readonly string[]
    changedLines: readonly number[]
  }, doc: {
    /** The whole document as read inside the lock, and exactly as it would be written (TRDD-BIARK6KN): the aligned views are not the file.
     *  A second argument, so the context keeps its old shape. */
    prevText: string
    nextText: string
  }) => void
}

export interface ReplaceResult {
  path: string
  /** Whether the atomic write completed, not merely whether a batch named lines. */
  didWrite: boolean
  /** Lines covered by the edit, ascending. Use didWrite to tell whether a write completed. */
  linesChanged: number[]
  /** A unified-ish diff of just the changed lines — the directive's "diff changes". */
  diff: string
}

/**
 * Split into lines while remembering whether the file ended with a newline.
 *
 * Rejoining with `\n` and unconditionally appending one would ADD a trailing
 * newline to a file that had none, which is a byte change the caller never asked
 * for — and byte-determinism is one of the directive's clauses, so a write that
 * quietly normalises is a write that fails it.
 */
function splitLines(text: string): { lines: string[]; trailingNewline: boolean } {
  const trailingNewline = text.endsWith('\n')
  const body = trailingNewline ? text.slice(0, -1) : text
  return { lines: body.split('\n'), trailingNewline }
}

/**
 * Apply a batch of `AT LINE N REPLACE X WITH Y` edits under the document's lock.
 *
 * ALL-OR-NOTHING: every edit is validated against the freshly-read file BEFORE any
 * is applied. A batch where edit 3 is stale leaves the file byte-identical — a
 * half-applied batch is the corruption this exists to prevent, not a partial
 * success to report.
 *
 * DETERMINISTIC: edits are applied by line number, each to its own line, so the
 * output depends only on (input, edits) and not on the order the caller listed
 * them. Two edits to the same line are refused rather than silently composed —
 * their result WOULD depend on order, which is the clause this enforces.
 */
export async function replaceAtLines(
  filePath: string,
  edits: readonly LineEdit[],
  opts: ReplaceOpts = {},
): Promise<ReplaceResult> {
  // Lock on the caller's IDENTITY key when it supplies one. Defaulting to the path
  // is safe ONLY for a corpus whose documents never move; for the pillars, a caller
  // that omits `lockKey` around a zone transition gets two locks and no exclusion
  // (see `documentLockKey`). The default exists so a one-off edit is not forced to
  // know the corpus root, not because path-keying is equivalent.
  const lockKey = opts.lockKey ?? filePath
  if (edits.length === 0) {
    throw classedError('USAGE', 'replaceAtLines: refusing an empty edit batch — a no-op write is a caller bug')
  }

  const seen = new Set<number>()
  for (const e of edits) {
    if (!Number.isInteger(e.line) || e.line < 1) {
      throw classedError('USAGE', `replaceAtLines: line must be a positive integer, got ${e.line}`)
    }
    // An EMPTY `expect` is not a degenerate case, it is the whole guard defeated.
    // The primitive is "AT LINE N REPLACE X WITH Y, and if X is not at line N the file
    // changed since you read it" — but `''` is a substring of EVERY string, so PASS 1's
    // `includes` passes unconditionally and PASS 2's `replace` prepends at index 0.
    // Measured before this check existed: `--expect "" --replace "anything goes. "` against
    // a PRRD golden rule exited 0 and prepended to a line the caller had never read,
    // reporting a successful edit. A CAS whose comparand matches everything is not a CAS.
    //
    // THE BLANK COMPARAND (ai-maestro#183) IS NOT THIS CASE. `expectBlank` names a
    // DIFFERENT predicate — `line.trim() === ''` — which matches ONLY a line with no
    // content, so PASS 1 can still block, and it blocks on every NON-blank line. The two
    // comparands are therefore distinguishable HERE, at the guard's own level, not merely
    // at the call site: this refusal stands exactly as it is, and a blank line gets a
    // comparand of its own that the empty one cannot impersonate.
    //
    // A blank mode carrying an EMPTY `expect` would be the same defeat wearing a
    // different hat — the guard's own predicate bypassed — so the mode refuses it rather
    // than silently accepting a comparand that matches everything.
    if (e.expectBlank) {
      if (e.expect !== '') {
        throw classedError(
          'USAGE',
          `replaceAtLines: edit at line ${e.line} carries BOTH an expected text and the blank ` +
            'comparand. A blank line has no content to match, so the two are mutually ' +
            'exclusive — name one, not both.',
        )
      }
      if (e.replace !== '') {
        throw classedError(
          'USAGE',
          `replaceAtLines: the blank comparand at line ${e.line} only DELETES a line; it cannot ` +
            'replace it. A blank comparand with a replacement would write a line the caller ' +
            'never read. To REPLACE a line, read it and pass its text as --expect.',
        )
      }
    } else if (e.expect === '') {
      throw classedError(
        'USAGE',
        `replaceAtLines: the expected text at line ${e.line} is empty. An empty X matches every ` +
          'line, so the staleness check could never block and the replacement would be blindly ' +
          'prepended to whatever that line now holds. Pass the text you actually read.',
      )
    }
    // An identity edit (--expect X --replace X) would write the very bytes it read back over
    // them: `after === before` by construction, so `didWrite` is false and the CLI reports a
    // successful edit that changed nothing (GitHub issue #6, card BBWS28YG). Measured: exit 0,
    // "edited ...", md5 unchanged. A no-op is a caller bug, not a success to report, and the
    // -expect-blank case is excluded because there `expect === replace === ''` is the
    // LEGAL line deletion, already checked above.
    if (!e.expectBlank && e.expect === e.replace) {
      throw classedError(
        'USAGE',
        `replaceAtLines: the edit at line ${e.line} would change nothing: --expect and --replace ` +
          'are identical, so the line would be rewritten with its own bytes. The write is refused ' +
          'rather than reported as a successful edit. Pass the text you want the line to become.',
      )
    }
    if (seen.has(e.line)) {
      throw classedError(
        'USAGE',
        `replaceAtLines: two edits target line ${e.line}. Their combined result would depend on ` +
          'application order, which breaks determinism — issue them as separate, re-read batches.',
      )
    }
    seen.add(e.line)
  }

  return withJsonLock(
    lockKey,
    async () => {
      // Read INSIDE the lock. Reading outside would re-open the very window the lock
      // closes: the caller's line numbers would be checked against a snapshot that a
      // peer could have replaced between the read and the acquire.
      const original = await readFile(filePath, 'utf-8')
      const { lines, trailingNewline } = splitLines(original)

      const validateComparand = (e: LineEdit): void => {
        const actual = lines[e.line - 1]
        const comparand = e.expectBlank ? 'blank' : e.wholeLine ? 'line' : 'text'
        if (actual === undefined) {
          throw new StaleDocumentError(filePath, e.line, e.expect, actual, comparand)
        }
        if (e.expectBlank) {
          // THE BLANK PREDICATE (ai-maestro#183): the line must carry NO CONTENT. It is
          // NOT the empty comparand — `''` is a substring of every string and would
          // match every line (the CAS defeat the guard above exists for), whereas this
          // matches only a line with nothing on it, and refuses every line that HAS
          // content. So the check still has teeth: a line that was blank and now carries
          // prose is a real change, and it BLOCKS.
          if (actual.trim() !== '') {
            throw new StaleDocumentError(filePath, e.line, e.expect, actual, 'blank')
          }
          return
        }
        if (e.wholeLine) {
          // Only a CR followed by LF is a delimiter; a bare CR at EOF is content.
          const crlf = actual.endsWith('\r') && (e.line < lines.length || trailingNewline)
          if (actual !== e.expect && !(crlf && actual.slice(0, -1) === e.expect)) {
            throw new StaleDocumentError(filePath, e.line, e.expect, actual, 'line')
          }
        } else if (!actual.includes(e.expect)) {
          throw new StaleDocumentError(filePath, e.line, e.expect, actual, 'text')
        }
      }

      const callerWholeLine = (e: LineEdit) => e.wholeLine === true && !e.expectBlank
      // TRDD-A9097GP5: check caller whole-line expectations first so a missing
      // timestamp cannot mask a stale comparison during edit derivation.
      for (const e of edits) if (callerWholeLine(e)) validateComparand(e)

      // PASS 0 — derived edits (TRDD-76GAIRQV), computed from THIS read, so a bump can never
      // be built from bytes a peer has since replaced. Each one is an ordinary LineEdit and
      // goes through PASS 1-3 with the caller's: one CAS, one gate, one write.
      // A hook that cannot derive says so only after PASS 3 has judged the caller's own edit: its message advised --no-bump for an edit
      // that the gate then refused in any case (TRDD-GJDICB30). Nothing is written either way.
      let deriveError: unknown
      let derived: LineEdit[] = []
      try {
        derived = opts.deriveEdits?.({ lines, edits }) ?? []
      } catch (err) {
        deriveError = err
      }
      // TRDD-IU6HDHQY: a FOLDED derived edit rides the caller's edit of the same line instead of taking a line of its own (see
      // LineEdit.fold). It is applied in PASS 2, to the text the caller's edit produced, so PASS 1 still checks only what the caller read.
      const folded = new Map<number, LineEdit>()
      const added: LineEdit[] = []
      for (const d of derived) {
        if (d.fold) {
          const target = edits.find((e) => e.line === d.line)
          if (!target || target.expectBlank || folded.has(d.line)) {
            throw new Error(`replaceAtLines: a folded derived edit at line ${d.line} needs exactly one caller edit of that line that does not delete it`)
          }
          folded.set(d.line, d)
          continue
        }
        if (seen.has(d.line)) {
          throw new Error(`replaceAtLines: a derived edit targets line ${d.line}, which the caller's batch already targets`)
        }
        added.push(d)
      }
      const batch: readonly LineEdit[] = added.length === 0 ? edits : [...edits, ...added]

      // PASS 1 — validate the remaining edits in batch order without mutating anything.
      for (const e of edits) if (!callerWholeLine(e)) validateComparand(e)
      for (const e of added) validateComparand(e)

      // PASS 2 — apply. Ordered by line so `diff` reads top-to-bottom regardless of
      // the order the caller listed them.
      // Snapshot BEFORE the mutation below: the pre-write check needs the old lines to
      // tell an id edit from a text edit, and the result is about to be built.
      const prevLines = [...lines]
      const ordered = [...batch].sort((a, b) => a.line - b.line)
      // The result is built as a NEW array rather than by splicing `lines` in place.
      // A splice would shift the line numbers of every LATER edit in the batch, so a
      // batch that deletes line 5 and then edits line 9 would aim the second edit at
      // whatever moved into slot 9. Rebuilding from the ORIGINAL array keeps every
      // edit's line number the caller's own — which is also what `changedLines`
      // reports (the lines the caller TARGETED, not the ones that moved).
      const byLine = new Map<number, LineEdit>()
      for (const e of ordered) byLine.set(e.line, e)
      const nextLines: string[] = []
      // The INDEX-ALIGNED view of the result, for the pre-write guard (PASS 3).
      //
      // WHY A SECOND ARRAY: the guard compares `prevLines[lineNo - 1]` with
      // `nextLines[lineNo - 1]` — the SAME index on both sides, which is the caller's
      // own coordinate for the line it named. A DELETION shifts the real next-document's
      // indices (deleting line 5 moves what was line 9 down to line 8), so handing the
      // guard the real array would make it compare the DELETED line against whatever
      // moved into its slot — a comparison between two unrelated lines, which is how a
      // deletion could trip a rule that was never violated.
      //
      // This array holds the post-edit content of each ORIGINAL line, so its indices
      // agree with `prevLines` and with `changedLines` by construction. A deleted line
      // reads as `''`, which carries no rule or clause declaration, so the guard's
      // corpus-wide checks (rule-number uniqueness, clause picking) see the same
      // declarations at the same coordinates as `prevLines` — and a blank line can
      // never BE a declaration, so a deletion cannot remove one from the corpus.
      const alignedNext: string[] = []
      const diffParts: string[] = []
      for (let i = 0; i < prevLines.length; i++) {
        const e = byLine.get(i + 1)
        const before = prevLines[i]
        if (!e) {
          nextLines.push(before)
          alignedNext.push(before)
          continue
        }
        if (e.expectBlank) {
          // A DELETION: the line leaves the document ENTIRELY. This is what an empty
          // --replace could never do — it emptied the line and left it there, which is
          // why a run of blank lines could be shortened only by FILLING blanks with
          // content, never by removing them (ai-maestro#183). The diff carries only the
          // `-` line, because in unified-diff terms a deleted line has no `+` counterpart.
          diffParts.push(`@@ line ${e.line} @@\n-${before}\n`)
          alignedNext.push('')
          continue
        }
        // Replace the FIRST occurrence only. A line carrying `expect` twice is
        // ambiguous, and replaceAll would rewrite text the caller never looked at.
        // FUNCTION replacement, not a string one. `String.prototype.replace` treats `$&`,
        // `` $` ``, `$'`, `$$` and `$n` in a STRING replacement as substitution patterns, so
        // `--replace "use $& twice"` against `--expect "cite the rule"` wrote
        // `use cite the rule twice` — bytes the caller never asked for, silently persisted to
        // a governance document. A replacer function's return value is used verbatim, which
        // is the only correct reading of a literal `--replace` argument from argv.
        let after = before.replace(e.expect, () => e.replace)
        // TRDD-IU6HDHQY: the folded derived edit of this line, on the text the caller's edit just produced. Same literal first-occurrence
        // replace, so a `$` in the stamp stays literal too.
        const fold = folded.get(e.line)
        if (fold) {
          if (!after.includes(fold.expect)) {
            throw new Error(`replaceAtLines: the folded derived edit at line ${e.line} expects text the caller's edit did not leave: ${JSON.stringify(fold.expect)}`)
          }
          after = after.replace(fold.expect, () => fold.replace)
        }
        nextLines.push(after)
        alignedNext.push(after)
        diffParts.push(`@@ line ${e.line} @@\n-${before}\n+${after}`)
      }

      // ZERO lines ⇒ an EMPTY document, not a document holding one empty line. The
      // trailing newline terminates the LAST line that is there; a document with no
      // lines has nothing to terminate.
      // Built BEFORE the veto so the veto judges the exact bytes that would land (TRDD-BIARK6KN).
      const next =
        nextLines.length === 0 ? '' : nextLines.join('\n') + (trailingNewline ? '\n' : '')

      // PASS 3 — the pre-write veto, on the exact content that would be persisted.
      // AFTER the apply (so it judges results, not intentions) and BEFORE the write
      // (so a refusal leaves the file byte-identical, like every other block here).
      if (opts.preWriteCheck) {
        opts.preWriteCheck(
          { prevLines, nextLines: alignedNext, changedLines: ordered.map((e) => e.line) },
          { prevText: original, nextText: next },
        )
      }
      if (deriveError !== undefined) throw deriveError

      // Byte-identical result ⇒ skip the write. Not an optimisation: a write that
      // changes nothing still bumps mtime, and mtime is what every freshness probe
      // and index-staleness check in lib/pillar/ keys on.
      const didWrite = next !== original
      if (didWrite) {
        await atomicWrite(filePath, next)
      }

      return {
        path: filePath,
        didWrite,
        linesChanged: ordered.map((e) => e.line),
        diff: diffParts.join('\n'),
      }
    },
    opts,
  )
}

/**
 * Insert whole new lines into a document under its lock — the CREATE primitive `prrdgrep add` uses.
 *
 * WHY a second primitive (TRDD-QC1CPVQ5): `replaceAtLines` can only rewrite a line the caller read.
 * A PRRD whose tier section runs to end-of-file has no non-declaration line after its last rule, a
 * zero-byte PRRD has no line at all, and anchoring on the last rule hands the grammar gate a line whose
 * id stays while its text grows — the version-bump refusal whose "bump it" hint steered callers into
 * folding a NEW rule into the previous one. An insertion changes no existing line, so it cannot trip that.
 *
 * `plan` picks the insertion point from the lines read INSIDE the lock, so no peer can move the section
 * between the decision and the write. The pre-write check gets an ALIGNED previous view: every inserted
 * line is compared against an empty line (an insertion, never a modification of an existing rule), while
 * the next view is the real resulting document, so number uniqueness is judged on what lands.
 *
 * `opts.deriveEdits` (TRDD-1GCB15D1) is honoured exactly as `replaceAtLines` honours it: called inside the lock on the lines just read
 * (AFTER `plan`, so a closure can carry what the plan decided), its edits ride the SAME write and the same pre-write check. WHY: `add`
 * must raise `highest-rule-number:` in the write that inserts the rule; a second read-modify-write could be raced by a peer or leave the
 * rule inserted and the record behind. Only plain replacements of an existing line are supported here (each is checked against `expect`
 * like PASS 1 of replaceAtLines); a line deletion or blank comparand is refused. A derived edit keeps its line number in the
 * previous view and the aligned next view, so the guard compares the old and new text of that line at the same index.
 */
export async function insertLines(
  filePath: string,
  plan: (lines: readonly string[]) => { index: number; lines: string[]; removeIndex?: number },
  opts: ReplaceOpts = {},
): Promise<ReplaceResult> {
  return withJsonLock(
    opts.lockKey ?? filePath,
    async () => {
      const original = await readFile(filePath, 'utf-8')
      // A zero-byte document has NO lines. splitLines would report one empty line, and inserting
      // before it would leave a stray blank line at the end of the new file.
      const { lines: readLines, trailingNewline } =
        original === '' ? { lines: [] as string[], trailingNewline: true } : splitLines(original)
      const { index, lines: planned, removeIndex } = plan(readLines)
      // WHY (TRDD-VPOJB06N): the removed line must be a line that was read. The last line of an unterminated document may be removed: that
      // deletes exactly its bytes, and the line before it keeps its own terminator ("\n", or "\r\n" in a CRLF file, whose "\r" stays on that line),
      // which the write below restores as the final newline (see endsWithNewline), so no byte is invented.
      if (removeIndex !== undefined && (!Number.isInteger(removeIndex) || removeIndex < 0 || removeIndex >= readLines.length)) {
        throw new Error(`insertLines: invalid removal (index ${removeIndex}) for ${filePath}`)
      }
      if (!Number.isInteger(index) || index < 0 || index > readLines.length || planned.length === 0) {
        throw new Error(`insertLines: invalid plan (index ${index}, ${planned.length} line(s)) for ${filePath}`)
      }
      // TRDD-M2PKDYCN: a CRLF document splits on \n only, so each of its lines already ends in \r, and the planners (`add`, `upgradePrrd`) hand
      // back plain lines. Joined with \n they landed as BARE LFs in a CRLF file. The fix is HERE, once, so every caller of the primitive keeps the
      // document's own ending and no planner adds a \r of its own. Inserted lines take the ending of the MAJORITY of the document's terminated
      // lines; a tie, or no terminated line at all, counts as LF. WHY a majority and not line 1: one odd line, such as an LF opening fence in a
      // CRLF file, must not decide the ending of every inserted line. Existing mixed lines are NOT repaired. An inserted line that already ends
      // in \r is never doubled, and in an LF document it is written as given. When the document has no final newline and the insertion is at its
      // end, the OLD last line gains the \r that now terminates it and the NEW last line carries none, so the file still ends without a line
      // ending, unless the removal takes that unterminated last line: then the write ends terminated (see endsWithNewline).
      // The old last line gains it in the previous view too (`lines` below feeds both views), so the guard sees an unchanged line, not an
      // edit of an existing rule. The unterminated last line is left out of the vote: it has no ending to count.
      const terminated = trailingNewline ? readLines : readLines.slice(0, -1)
      const crlf = terminated.filter((l) => l.endsWith('\r')).length * 2 > terminated.length
      const withCr = (l: string) => (l.endsWith('\r') ? l : `${l}\r`)
      // WHY endsWithNewline (TRDD-VPOJB06N): the join puts a newline only BETWEEN lines, so when the removed line is the last line of an unterminated
      // document, the line before it would lose its terminator, and the write adds the final newline that restores it. The output then ends
      // terminated, so unterminatedEnd is off and every inserted line takes the document's ending like any other line.
      const endsWithNewline = trailingNewline || removeIndex === readLines.length - 1
      const unterminatedEnd = crlf && !endsWithNewline && index === readLines.length
      const lines = unterminatedEnd ? [...readLines.slice(0, -1), withCr(readLines[readLines.length - 1])] : readLines
      const inserted = crlf ? planned.map((l, k) => (unterminatedEnd && k === planned.length - 1 ? l : withCr(l))) : planned
      // One element = one physical line, or the aligned views below would disagree with the file.
      // A single TRAILING \r is allowed (TRDD-RY9I7EKB): the document splits on \n only, so in a CRLF file every existing line already ends
      // in \r, and an inserted line must carry the same ending or the file ends up with mixed line endings. Any other \r or \n is still refused.
      if (inserted.some((l) => /[\r\n]/.test(l.endsWith('\r') ? l.slice(0, -1) : l))) throw new Error('insertLines: an inserted line may not contain a line break')
      // Derived edits (see the doc comment): applied to the ORIGINAL lines, so their line numbers are the caller's own.
      const derived = opts.deriveEdits ? opts.deriveEdits({ lines, edits: [] }) : []
      const edited = [...lines]
      const seen = new Set<number>()
      for (const d of derived) {
        if (d.expectBlank) throw new Error('insertLines: a derived edit may not use a blank comparand')
        if (d.line - 1 === removeIndex) throw new Error(`insertLines: a derived edit targets line ${d.line}, which the plan removes`)
        // TRDD-IU6HDHQY: `fold` rides a caller's edit of the same line, and insertLines has no caller edit of a line to fold onto.
        if (d.fold) throw new Error('insertLines: a folded derived edit is only supported by replaceAtLines')
        if (seen.has(d.line)) throw new Error(`insertLines: two derived edits target line ${d.line}`)
        seen.add(d.line)
        const actual = lines[d.line - 1]
        if (actual === undefined || d.expect === '' || !actual.includes(d.expect)) {
          throw new StaleDocumentError(filePath, d.line, d.expect, actual, 'text')
        }
        // FUNCTION replacement so `$&` and friends in `replace` stay literal (see replaceAtLines PASS 2).
        edited[d.line - 1] = actual.replace(d.expect, () => d.replace)
      }
      // WHY removeIndex (TRDD-VPOJB06N, promote and demote): a plan may drop ONE read line in the same write, so a rule leaves its section
      // and lands in the other with one atomic write. The removed line keeps its slot in the ALIGNED view as an empty string (what
      // replaceAtLines does for a deletion), so the guard compares index for index with prevAligned; the written document is the view
      // without that slot. With no removeIndex both views are exactly the arrays they were before. The pre-write gate (preWriteCheck) and
      // linesChanged see this ALIGNED view, not the bytes written: linesChanged numbers lines in it, and the removed slot still counts as a line.
      const alignedNext: string[] = []
      const nextLines: string[] = []
      for (let i = 0; i <= edited.length; i++) {
        if (i === index) {
          alignedNext.push(...inserted)
          nextLines.push(...inserted)
        }
        if (i === edited.length) break
        if (i === removeIndex) {
          alignedNext.push('')
        } else {
          alignedNext.push(edited[i])
          nextLines.push(edited[i])
        }
      }
      const prevAligned = [...lines.slice(0, index), ...inserted.map(() => ''), ...lines.slice(index)]
      // A derived or removed line is numbered in the NEXT document: it moves down by the insertion when it sits at or after the insertion point.
      const shifted = (line: number) => (line - 1 < index ? line : line + inserted.length)
      const changedLines = [
        ...derived.map((d) => shifted(d.line)),
        ...(removeIndex === undefined ? [] : [shifted(removeIndex + 1)]),
        ...inserted.map((_, k) => index + k + 1),
      ].sort((a, b) => a - b)
      const nextText = nextLines.join('\n') + (endsWithNewline ? '\n' : '')
      if (opts.preWriteCheck) opts.preWriteCheck({ prevLines: prevAligned, nextLines: alignedNext, changedLines }, { prevText: original, nextText })
      await atomicWrite(filePath, nextText)
      const removal = removeIndex === undefined ? '' : `@@ line ${removeIndex + 1} @@\n-${lines[removeIndex]}\n`
      return {
        path: filePath,
        didWrite: true,
        linesChanged: changedLines,
        diff:
          derived.map((d) => `@@ line ${d.line} @@\n-${lines[d.line - 1]}\n+${edited[d.line - 1]}`).join('\n') +
          (derived.length ? '\n' : '') +
          removal +
          `@@ line ${index + 1} @@\n` + inserted.map((l) => `+${l}`).join('\n'),
      }
    },
    opts,
  )
}

/**
 * Why a document that is a link is not written, or null for any other. The writers below put a new file in the place of the document, so the link
 * became a copy and the file behind it kept the old text: two documents with one id (TRDD-TJJO30DT). The link is not followed, because it can
 * lead out of the corpus, where no lock and no check of this tool holds. A document in a linked FOLDER is a file of its own and is written.
 */
export function linkRefusal(filePath: string): string | null {
  try {
    if (!fsSync.lstatSync(filePath).isSymbolicLink()) return null
  } catch {
    return null // not there yet: a new document
  }
  const target = resolve(dirname(filePath), fsSync.readlinkSync(filePath))
  return `could not run — ${filePath} is a link to ${target}, and no command writes through a link, nothing written. Work on the document where it lies, or put the file itself in the place of the link`
}

/**
 * Write via temp + rename, so a PROCESS crash mid-write can never leave a
 * half-written document. `rename(2)` is atomic within a filesystem, and the temp
 * file is a sibling precisely so it lands on the same one.
 *
 * PROCESS, not power: there is no fsync before the rename, so a power loss or
 * kernel panic can still surface a zero-length or stale file. That is a deliberate
 * scope choice for a markdown corpus (json-io.ts DOES fsync, because a torn JSON
 * state file is unrecoverable); do not read this comment as a durability claim.
 *
 * The temp name is RANDOM and the open is EXCLUSIVE: two processes that somehow
 * reach here for the same path (a stale-broken lock, per json-io's documented
 * two-holders hazard) then collide on EEXIST only — a predictable `tmp.<pid>`
 * name would let one writer silently truncate the other's in-flight temp.
 */
export async function atomicWrite(filePath: string, content: string): Promise<void> {
  const linked = linkRefusal(filePath)
  if (linked !== null) throw classedError('RULE', linked)
  // PRESERVE THE ORIGINAL'S MODE. A temp created at the default `0666 & ~umask`
  // and renamed onto the document would silently REPLACE the permissions of the
  // file it rewrites. Measured: a 0444 (write-protected) governance document came
  // back 0644 after one `edit`, i.e. the tool that edits rule files also quietly
  // unprotects them, and the next writer no longer meets the refusal the 0444
  // existed to raise. Fallback 0o644 is mode-EXACT (umask-blind) when the target
  // is absent — the ACCEPTED decision, mirroring the sync twin below.
  let mode = 0o644
  try {
    // The rule lives in resolveExistingMode so a test can check it: a directory, FIFO or device
    // passed here would otherwise contribute a mode that means nothing for the file installed.
    mode = resolveExistingMode(await stat(filePath))
  } catch {
    // Original absent: the new file is created with 0o644 regardless of umask.
  }
  let tmp = ''
  let fd: Awaited<ReturnType<typeof open>> | null = null
  let created = false
  try {
    // Retry ONLY on EEXIST (2^-64 per attempt); every other error (EACCES,
    // ENOENT) throws so an unwritable directory fails loudly, not loops.
    for (;;) {
      tmp = `${filePath}.tmp-${cryptoSync.randomBytes(8).toString('hex')}`
      try {
        // Open at 0o600: the temp is private even before the explicit mode set,
        // and open()'s mode argument is umask-masked. The exact final mode is
        // applied on the owned descriptor AFTER the write, never before: writing
        // through a descriptor clears S_ISUID/S_ISGID, so chmod-then-write would
        // silently strip a set-user-ID/set-group-ID target (measured: 0o4755 -> 0o755).
        fd = await open(tmp, 'wx', 0o600)
        created = true
        break
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
      }
    }
    await fd!.writeFile(content, 'utf-8')
    await fd!.chmod(mode)
    await fd!.close()
    fd = null
    await rename(tmp, filePath)
  } catch (err) {
    // Best-effort cleanup, mirroring the sync twin: close any still-open
    // descriptor, and remove only a temp THIS call created — a stray
    // `*.tmp-<hex>` beside a corpus document is exactly the kind of litter that
    // makes a later `walkDocuments` count wrong. The temp sits in filePath's own
    // directory, so on a directory-shaped target residue lands in the parent
    // dir — the tests scan there.
    if (fd !== null) {
      try { await fd.close() } catch { /* already closed */ }
    }
    if (created) {
      try { await unlink(tmp) } catch { /* best effort */ }
    }
    throw err
  }
}

/**
 * The SYNCHRONOUS twin of {@link atomicWrite} — same recipe, same guarantees.
 *
 * It exists because `lib/trdd-store.ts`'s write sites (`editAt`,
 * `advanceColumn`) are synchronous functions, and making them async would change their
 * signature for every caller — the restructuring TRDD-7S27HJCS deliberately did not want
 * bolted onto a write-atomicity fix. Two thin entry points over ONE documented recipe is
 * not duplication; a second hand-rolled tmp+rename in another module would be, and that is
 * precisely how the mode bug below gets re-introduced.
 *
 * WHY those sites needed this at all (TRDD-7S27HJCS): they used a plain `writeFileSync`,
 * which TRUNCATES the target and then writes, so a crash between the two steps leaves a
 * truncated or empty governance card. They ran under a lock imported from `json-io`, whose
 * own contract is "ATOMIC (tmp + rename)" — so the module borrowed the serialisation from an
 * atomic writer and then did not write atomically. A lock answers "can two writers collide";
 * atomicity answers "can ONE writer leave a half-file", and the second is what a crash asks.
 */
export function atomicWriteSync(filePath: string, content: string): void {
  // WHY (defect this prevents): the old temp name was `${filePath}.tmp.${process.pid}` —
  // predictable — and the write was non-exclusive, so a colliding file was silently
  // truncated, and the catch-path unlinkSync could delete a temp this call never
  // created. randomBytes + openSync 'wx' close both holes.
  // Edge: a target within ~21 chars of NAME_MAX(255) may hit ENAMETOOLONG on the
  // longer temp name; acceptable for this store's path shapes.
  let mode = 0o644
  try {
    // Same rule as the async twin, through the same function (TRDD-16CBMUZU).
    mode = resolveExistingMode(fsSync.statSync(filePath))
  } catch {
    // Original absent. EXISTENCE semantics kept (the old code created the target too
    // — statSync only fed the chmod); MODE semantics CHANGED to exactly 0o644, umask-blind: the
    // old code got 0o666 & ~umask (0o600 under umask 0o077). Accepted (TRDD-UJHD36GF), mirrored 1:1
    // by the async twin above.
  }
  let tmp = ''
  let fd = -1
  let created = false
  try {
    // Retry ONLY on EEXIST (2^-64 per attempt); every other error (EACCES,
    // ENOENT) throws so an unwritable directory fails loudly, not loops.
    for (;;) {
      tmp = `${filePath}.tmp-${cryptoSync.randomBytes(8).toString('hex')}`
      try {
        // Open at 0o600: the temp is private even before the fchmod, and
        // openSync's mode argument is umask-masked. The exact final mode is
        // set on the owned descriptor AFTER the write, never before: writing
        // through a descriptor clears S_ISUID/S_ISGID, so fchmod-then-write
        // would silently strip a set-user-ID/set-group-ID target (measured: 0o4755 -> 0o755).
        fd = fsSync.openSync(tmp, 'wx', 0o600)
        created = true
        break
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
      }
    }
    fsSync.writeFileSync(fd, content, 'utf-8')
    fsSync.fchmodSync(fd, mode)
    fsSync.closeSync(fd)
    fd = -1
    fsSync.renameSync(tmp, filePath)
  } catch (err) {
    if (fd !== -1) {
      try { fsSync.closeSync(fd) } catch { /* already closed */ }
    }
    // Remove only a temp this call created. The temp sits in filePath's
    // own directory, so on a directory-shaped target residue lands in the
    // parent dir — the tests scan there.
    if (created) {
      try { fsSync.unlinkSync(tmp) } catch { /* best effort */ }
    }
    throw err
  }
}

/** {@link atomicWriteSync} for a document of a corpus: a link is refused, as its asynchronous twin does. */
export function writeDocumentSync(filePath: string, content: string): void {
  const linked = linkRefusal(filePath)
  if (linked !== null) throw classedError('RULE', linked)
  atomicWriteSync(filePath, content)
}
