/**
 * TRDD-D7KVF4HQ — the shared CLI core behind `prrdgrep` and `specgrep`.
 *
 * ONE implementation, N entry points — the same shape `scripts/pillar-cli` already
 * uses for the launcher (it dispatches on `basename $0`). `scripts/prrdgrep.mjs` and
 * `scripts/specgrep.mjs` are four-line wrappers that hand this function a `PillarKind`
 * and nothing else. Two near-identical CLIs would drift on the day one of them gained
 * a flag, and the drift would be invisible: each would keep passing its own tests.
 *
 * WHY THIS IS NOT `trddgrep` WITH A `--kind` FLAG. trddgrep's centre of gravity is the
 * blocker GRAPH — `why`, `roots`, `unblocks`, `next`, `board` all answer "what is
 * holding this up?", and neither PRRD nor SPEC has blockers, columns, or a lifecycle.
 * Forcing them into it would mean a tool whose help text is mostly verbs that refuse.
 * What the three genuinely share is the corpus reader (`lib/pillar/store.ts`) and the
 * write seam (`lib/pillar/edit.ts`), and those are shared as libraries — which is the
 * sharing that matters, because it is where correctness lives.
 *
 * THE EDIT VERB IS THE POINT (USER, 2026-08-03). Design folders are symlinked between
 * agents, so N agents in N processes edit one corpus with nothing serialising them.
 * The USER specified the primitive verbatim: **AT LINE N REPLACE X WITH Y** — "so if X
 * is not found, this means the file has changed and the command is blocked". That is
 * `replaceAtLines`, and these CLIs are how a human or an agent reaches it.
 *
 * EXIT CODES — grep's trichotomy, which every pillar tool here already follows:
 *   0  the query answered, or the edit landed
 *   1  nothing matched (an unknown id, a search with no hits)
 *   2  THE COMMAND COULD NOT RUN — no corpus, a bad flag, or a BLOCKED edit
 *   3  PARTIAL ANSWER — list/search printed every readable record and named each refused
 *      (language-fenced) document on stderr; every document refused is 3 with empty stdout
 *
 * A blocked edit is a 2, not a 1: the caller asked for a mutation and none happened,
 * which is a different answer from "I looked and found nothing". Because 2 also covers
 * "no corpus", a retry loop must NOT key on the code alone — the stale block prints
 * `STALE` as its first stderr token precisely so a caller can tell "re-read and retry"
 * from "you are in the wrong directory", which is a distinction no exit code in the
 * trichotomy can carry. A GRAMMAR refusal (lib/pillar/edit-guard, TRDD-2R34M8FA)
 * prints `BLOCKED` as its first token — the third exit-2 class: the edit itself is
 * illegal, so unlike STALE, re-reading and retrying unchanged refuses identically.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import type { CorpusScope, PillarKind } from './kinds'
import { corpusRootFor, DESIGN_DIRNAME, PRRD_DECLARATION_RE, PRRD_DOCUMENT_NAME, PRRD_META_SOURCE_KEY, PRRD_RULE_DASH, PRRD_TIER_HEADING, prrdTierOfHeading, TRDD_KIND } from './kinds'
import { findDesignRoot, type DesignRootRule } from './design-root'
import { userDesignRoot } from './user-design-root'
import { initPrrdScope, isoLocalNow, PRRD_UPDATED_KEY, PRRD_VERSION_KEY, PrrdNoFrontmatterError, upgradePrrd } from './prrd-init'
import { formatMetaBlock, MetaSetError, metaViolations, newRuleMeta, parseMetaArg, ruleData, setMetaKey, splitMeta, updatedStampFor, type MetaEntry } from './prrd-meta'
import { assertCorpusRoot, findRecord, linkedFolders, recordSpanEnd, recordsOf, walkDocuments, walkRecords, type PillarRecord } from './store'
import { isFenceRefusal, refuseLanguageFence } from '../gray-matter-nocache'
import { askForErrorClass, classOfError, ERROR_CLASSES, finish, type ErrorClass } from './finish'
import { documentLockKeyFor, insertLines, replaceAtLines, StaleDocumentError, type LineEdit, type ReplaceOpts } from './edit'
import { GuardedEditError, lintPillarCorpus, pillarPreWriteCheck } from './edit-guard'
import { frontmatterClose, highestDeclaredNumber, HIGHEST_RULE_NUMBER_KEY, NumberRecordError, readNumberRecord, recordRaiseEdits } from './prrd-number-record'
import { versionLine } from './plugin-version'
import { makeStdioPipeSafe } from './stdio'
import { runningCopyLines, toolCommand } from './self-name'
import { correctFrom } from './correction'
import { groupRefusal } from './group-folders'
import { readSpecSourceLines } from './spec-read'
import { fencedLineMask } from './fence-mask'
import { EDIT_SWITCHES, EDIT_VALUED, helpVerb, listed, PILLAR_GLOBAL_VALUED, pillarVerbs, verbsWith } from './verb-options'

/** Colour, but only for a human. A pipe or a test spawn gets clean bytes. */
export function palette(useColour: boolean) {
  const w = (code: string) => (s: string) => (useColour ? `\x1b[${code}m${s}\x1b[0m` : s)
  return { b: w('1'), d: w('2'), r: w('31'), g: w('32'), y: w('33'), c: w('36') }
}

/** The usage error for one edit carrying both comparands (TRDD-39L1CR6B); one text for both flag orders. */
const expectBothMessage = (n: number): string =>
  `edit #${n} has both --expect and --expect-blank — they are rival comparands for one line ` +
  '(--expect-blank would win and skip the --expect compare-and-swap); pass exactly one'

/**
 * One `--at-line N --expect X --replace Y` triple, and its repeats.
 *
 * The flags REPEAT so a caller can issue a batch, and the batch matters: `replaceAtLines`
 * is all-or-nothing, so a two-edit batch where the second is stale leaves the file
 * byte-identical. A CLI that could only ever send one edit could never reach that
 * guarantee, and the atomicity the USER asked for would exist in the library and be
 * unreachable from the tool that exists to expose it.
 *
 * Parsed by a LEFT-TO-RIGHT scan rather than by index arithmetic on a shared list.
 * trddgrep's own header records why: locating a flag by index in a list that still
 * holds other flags is an ordering hazard that returns with every flag added.
 */
export function parseEditFlags(argv: string[]): { edits: ParsedEdit[]; rest: string[] } {
  const edits: ParsedEdit[] = []
  const rest: string[] = []
  let current: ParsedEdit | null = null

  // The three VALUE fields. `expectBlank` is deliberately NOT among them: it is a
  // VALUELESS flag handled above, so it never takes a value, and widening this to
  // `keyof LineEdit` would admit the boolean field whose value is not a string.
  const field = (flag: string): 'line' | 'expect' | 'replace' | null =>
    flag === '--at-line' ? 'line' : flag === '--expect' ? 'expect' : flag === '--replace' ? 'replace' : null

  for (let i = 0; i < argv.length; i++) {
    // POSIX END OF OPTIONS (TRDD-5XA4KO31): the marker is COPIED into the rest along with everything after it,
    // so the caller's own positional parse sees exactly where the caller put it, and a marker inside a value
    // slot is still a value. Nothing after it is read as an edit flag here.
    if (argv[i] === "--") {
      rest.push("--", ...argv.slice(i + 1))
      break
    }
    // `--at-line=3` is `--at-line 3` (TRDD-5XA4KO31). Only the three VALUE fields take the `=` form, so
    // `--expect-blank=1` is not a switch: it falls through to the rest and is refused there as an unknown token.
    const eqAt = argv[i].startsWith("--") ? argv[i].indexOf("=") : -1
    const token = eqAt < 0 ? argv[i] : argv[i].slice(0, eqAt)
    const inline = eqAt < 0 ? undefined : argv[i].slice(eqAt + 1)
    // WHY first: an option that the verb table does not list for `edit` is never read here, so the usage of `edit`
    // names every option that this parse takes (TRDD-YTMZIMXM).
    if (!EDIT_SWITCHES.includes(token) && !EDIT_VALUED.includes(token)) {
      rest.push(argv[i])
      continue
    }
    // `--allow-empty-replace` is VALUELESS and binds to the edit whose `--replace` it follows
    // (TRDD-T27443EX): a batch where edit 1 opts in must not let edit 2 write an empty
    // replacement too. It is legal ONLY after that edit's `--replace`; it never opens an edit
    // and never consumes the next token. Why strict: binding by bare position let a misplaced
    // flag (before `--at-line`, or at the start of a later edit) open a phantom edit or opt the
    // WRONG edit in, so a failed `$(...)` in edit 1 could still write empty.
    if (token === "--allow-empty-replace" && inline === undefined) {
      if (!current || current.replace === undefined) {
        // The suffix says WHICH misplacement it was; the bare prefix left a batch author guessing
        // which of several edits the flag was attached to (TRDD-CFNN5M55).
        const where = current
          ? ` — edit #${edits.length} has no --replace yet`
          : ' — no edit has started yet (it must follow an edit\'s --replace)'
        throw new UsageError(
          `--allow-empty-replace must follow the --replace of the edit it applies to (it opts in only that edit)${where}`,
        )
      }
      if (current.allowEmptyReplace) {
        throw new UsageError(`--allow-empty-replace given twice for edit #${edits.length}`)
      }
      current.allowEmptyReplace = true
      continue
    }
    // `--expect-blank` is VALUELESS and binds to the CURRENT edit (ai-maestro#183): it
    // names the comparand "this line carries NO CONTENT", which is the comparand a
    // blank line can actually match. The only TEXT comparand that matches a blank line
    // is the EMPTY one, and the empty one is refused by the CAS-defeat guard
    // (lib/pillar/edit.ts) because it matches every line and would defeat the
    // staleness check. So the blank line gets a comparand of its own, distinguishable
    // at the guard's level — not merely here.
    //
    // It NEVER opens an edit and never consumes the next token. It binds to the edit
    // being assembled, and it is legal only AFTER that edit's `--at-line` — a flag
    // before any edit has started would attach to nothing, and one after a finished
    // edit would attach to the wrong one.
    if (token === '--expect-blank' && inline === undefined) {
      if (!current || current.line === undefined) {
        const where = current
          ? ` — edit #${edits.length} has no --at-line yet`
          : ' — no edit has started yet (it must follow an edit\'s --at-line)'
        throw new UsageError(
          `--expect-blank must follow the --at-line of the edit it applies to (it names THAT edit's comparand)${where}`,
        )
      }
      if (current.expectBlank) {
        throw new UsageError(`--expect-blank given twice for edit #${edits.length}`)
      }
      // WHY (TRDD-39L1CR6B): `--expect` and `--expect-blank` are two RIVAL comparands for one
      // line, and runPillarEdit returns from its blank branch without ever reading `expect`.
      // Accepting both let `--expect "<stale text>" --expect-blank` skip the compare-and-swap
      // and delete whatever blank line now sits there, exit 0 (measured on all three tools,
      // where the same command without `--expect-blank` exits 2 STALE). Refused here, at parse
      // time, so no order of the two flags can reach the write. The mirror check for
      // `--expect` arriving AFTER `--expect-blank` sits in the value-field branch below.
      if (current.expect !== undefined) {
        throw new UsageError(expectBothMessage(edits.length))
      }
      current.expectBlank = true
      continue
    }
    const key = field(token)
    if (!key) {
      rest.push(argv[i])
      continue
    }
    // `--at-line` ALWAYS opens the next edit; the other two open one only when the
    // current edit already has that field. This is not symmetry for its own sake — it
    // is the USER's own word order, `AT LINE N REPLACE X WITH Y`, where the line is the
    // LEADING token. Under a plain "any repeat opens the next edit" rule, a trailing
    // `--expect A --replace B --at-line 9 --expect C --replace D` binds line 9 to the
    // FIRST pair (its `line` slot was still free), silently aiming edit 1 at edit 2's
    // line. Measured, on exactly that command line, before this branch existed.
    if (!current || key === 'line' || current[key] !== undefined) {
      current = {}
      edits.push(current)
    }
    // The other order of the TRDD-39L1CR6B check (see the `--expect-blank` branch): an
    // `--expect` that binds to an edit already carrying `--expect-blank` would otherwise be
    // stored and then ignored by the blank branch of runPillarEdit.
    if (key === 'expect' && current.expectBlank) {
      throw new UsageError(expectBothMessage(edits.length))
    }
    // A marker as the space-form value is a MISSING value, never the literal '--' in the document; an empty
    // value is still legal here (--allow-empty-replace exists for exactly that), while `--replace=` — the POSIX
    // twin with nothing after the `=` — is a truncated flag, so it takes the missing-value path (TRDD-5XA4KO31).
    const raw = inline !== undefined ? inline : argv[++i]
    const value = raw === undefined || (inline === undefined && raw === '--') ? undefined : raw
    if (value === undefined) throw new UsageError(`${token} needs a value`)
    if (key === 'line') {
      const n = Number(value)
      if (!Number.isInteger(n) || n < 1) {
        throw new UsageError(`--at-line takes a positive integer, not ${JSON.stringify(value)}`)
      }
      current.line = n
    } else {
      current[key] = value
    }
  }
  return { edits, rest }
}

/**
 * A parsed edit as the CLI sees it: the library `LineEdit` fields plus the CLI-only
 * `--allow-empty-replace` opt-in (TRDD-T27443EX). The flag stays out of `LineEdit` on
 * purpose — `replaceAtLines` has no business knowing about a caller-safety switch.
 */
export type ParsedEdit = Partial<LineEdit> & { allowEmptyReplace?: boolean }

/** A caller-input fault: exits 2, because the command could not run as asked. */
export class UsageError extends Error {
  readonly errorClass = 'USAGE'
}

/**
 * POSIX END OF OPTIONS (`--`, TRDD-5XA4KO31) — the ONE predicate for this core, as trddgrep keeps its own.
 * The first marker ends option parsing: every token after it is a POSITIONAL, even one spelled `-x` or
 * `--foo`, a second marker included. It is never a flag and never a flag's value.
 */
function optionsEnd(list: readonly string[]): number {
  const i = list.indexOf("--")
  return i < 0 ? list.length : i
}

/** Strip the first VALUELESS `--name` BEFORE the marker; one after it is a positional. */
function takeSwitch(list: string[], name: string): [boolean, string[]] {
  const i = list.indexOf(name)
  if (i < 0 || i >= optionsEnd(list)) return [false, list]
  return [true, [...list.slice(0, i), ...list.slice(i + 1)]]
}

/** Every option of the two tools, for the correction of a misspelled one (TRDD-GSRPMTMG). A test holds it against the options read below. */
const OPTIONS = [
  '--design-dir', '--limit', '--scope', '--porcelain', '--json', '--meta', '--path', '--user', '--upgrade', '--no-bump', '--at-line', '--expect',
  '--expect-blank', '--replace', '--allow-empty-replace', '--error-class', '--version', '--help',
]

/**
 * Pull `--name <value>` — or its POSIX twin `--name=<value>` — out of the list BEFORE the end-of-options
 * marker. The two spellings are ONE branch (TRDD-5XA4KO31), so a flag can never be honoured in one form
 * and silently dropped in the other.
 *
 * A MISSING value is a UsageError, never `''`. The old `?? ''` failed OPEN in both
 * callers and neither failure was visible: `Number('') === 0`, and `0` is `--limit`'s
 * documented "no limit" sentinel, so a truncated `--limit` UNCAPPED the output the cap
 * exists to bound (measured: 60 of 60 records instead of the 50-row cap). `path.resolve('')`
 * is the cwd, so a valueless `--design-dir` silently pointed the tool at `<cwd>` instead of
 * `<cwd>/design` and then blamed the working directory in its diagnostic. `--limit=` is that same
 * truncation, so an EMPTY `=` value takes this path too, never the empty string; and the marker is
 * never consumed as a value.
 */
function takeFlag(list: string[], name: string): [string | undefined, string[]] {
  const end = optionsEnd(list)
  const at: number[] = []
  for (let i = 0; i < end; i++) if (list[i] === name || list[i].startsWith(`${name}=`)) at.push(i)
  if (at.length === 0) return [undefined, list]
  // A REPEAT is a could-not-run, never a silent last-wins: both spellings are ONE flag, so `--limit 5 --limit=6`
  // is the same flag given twice (TRDD-5XA4KO31).
  if (at.length > 1) throw new UsageError(`${name} given twice`)
  return takeFlagAt(list, name, at[0])
}

/**
 * Remove the ONE occurrence of `--name <value>` / `--name=<value>` found at index `i`, and return its value and the rest.
 * WHY its own function (TRDD-4JWNJQEE increment D): `takeFlag` (given twice is an error) and `takeRepeatedFlag` (`--meta`,
 * given any number of times) must read a value by the SAME rules — the `=` form, an empty `=` value and a marker as the value
 * are all a missing value — so the rule lives here once and the two callers differ only in how many occurrences they accept.
 */
function takeFlagAt(list: string[], name: string, i: number): [string, string[]] {
  if (list[i] !== name) {
    const inline = list[i].slice(name.length + 1)
    if (inline === "") throw new UsageError(`${name} needs a value`)
    return [inline, [...list.slice(0, i), ...list.slice(i + 1)]]
  }
  const value = list[i + 1]
  if (value === undefined || value === "--") throw new UsageError(`${name} needs a value`)
  return [value, [...list.slice(0, i), ...list.slice(i + 2)]]
}

/**
 * Pull EVERY `--name <value>` / `--name=<value>` out of the list BEFORE the end-of-options marker, in the order typed
 * (TRDD-4JWNJQEE increment D: `prrdgrep add --meta a:b --meta c:d`). A token after the marker is a positional, so rule text
 * that happens to read `--meta` stays rule text.
 */
function takeRepeatedFlag(list: string[], name: string): [string[], string[]] {
  const values: string[] = []
  let rest = list
  for (;;) {
    const end = optionsEnd(rest)
    let i = 0
    while (i < end && rest[i] !== name && !rest[i].startsWith(`${name}=`)) i++
    if (i >= end) return [values, rest]
    const [value, after] = takeFlagAt(rest, name, i)
    values.push(value)
    rest = after
  }
}

/**
 * The refusal for a PRRD that does not exist yet (TRDD-H4MWHRP0). It names the verb that fixes it and the
 * fact an agent needs to keep working: with no PRRD there are no project rules. The suggested scope follows
 * where the walk landed — LOCAL when the start is inside .claude/local, PROJECT otherwise.
 */
export function noPrrdHint(missing: string, rule: DesignRootRule | 'flag'): string {
  const scope = rule === 'local-scope' || rule === 'local-walk-up' ? 'local' : 'project'
  return (
    `no PRRD yet (${missing} does not exist) — \`${toolCommand('prrdgrep')} init --scope ${scope}\` creates an empty one ` +
    '(the design/ tree and a PRRD.md with no rules; scopes: project, local, user). Until then the project has ' +
    'no project rules.'
  )
}

export { fencedLineMask }

/**
 * Where a NEW rule line of `tier` goes in a PRRD read as `lines`, and the lines to insert there (TRDD-VPOJB06N). This is the placement
 * `add` has always used, shared with `promote` and `demote`, so a rule moved into a tier lands exactly where a rule created in that tier
 * would. A missing tier heading is created: GOLDEN goes before an existing SILVER heading, otherwise the section is appended at end of
 * file. The index is into `lines` as read, before any line the caller removes.
 */
function tierInsertion(lines: readonly string[], tier: 'golden' | 'silver', newLine: string): { index: number; lines: string[] } {
  const fenced = fencedLineMask(lines)
  // A heading or `---` inside a fenced code block (a quoted PRRD anatomy, an example) is
  // text, not structure: it must neither be taken as the tier's heading nor end its section.
  const blankBefore = (at: number) => (at > 0 && lines[at - 1].trim() !== '' ? [''] : [])
  const place = (index: number, block: string[]) => ({ index, lines: block })
  const findHeading = (of: 'golden' | 'silver') => lines.findIndex((l, i) => !fenced[i] && prrdTierOfHeading(l) === of)
  const headingIdx = findHeading(tier)
  if (headingIdx < 0) {
    // No heading for this tier: create it. GOLDEN goes before an existing SILVER heading
    // (the anatomy's order); otherwise the new section is appended at end-of-file.
    const silverIdx = tier === 'golden' ? findHeading('silver') : -1
    if (silverIdx >= 0) return place(silverIdx, [...blankBefore(silverIdx), PRRD_TIER_HEADING.golden, '', newLine, ''])
    return place(lines.length, [...blankBefore(lines.length), PRRD_TIER_HEADING[tier], '', newLine])
  }
  // THE INSERTION POINT IS THE END OF THE TIER'S OWN SECTION — never proximity to a rule.
  // "After the last rule" would put a SILVER rule in the GOLDEN section; "the line after the
  // declaration" lands INSIDE a multi-line rule (G12.1 on the live PRRD spans 146-172). The
  // section ends at its `---` divider, the next `## ` heading, or END OF FILE — the last
  // case used to be refused, and 3 of the 4 real PRRDs with rules end that way.
  let sectionEnd = lines.length
  for (let i = headingIdx + 1; i < lines.length; i++) {
    if (fenced[i]) continue
    if (/^---\s*$/.test(lines[i]) || /^##\s/.test(lines[i])) { sectionEnd = i; break }
  }
  // After the section's last CONTENT line (so after the previous rule's continuation lines,
  // never between them), ahead of any trailing blank lines.
  let end = sectionEnd
  while (end > headingIdx + 1 && lines[end - 1].trim() === '') end--
  // A bullet directly after another list line continues the list; after the heading or
  // prose it needs a blank line; before a following non-blank boundary it needs one too.
  const lead = /^\s*-\s|^\s+\S/.test(lines[end - 1]) ? [] : blankBefore(end)
  const trail = end < lines.length && lines[end].trim() !== '' ? [''] : []
  return place(end, [...lead, newLine, ...trail])
}

/**
 * Run the CLI for one pillar. Never returns — it always exits with a trichotomy code.
 *
 * `argv` is `process.argv.slice(2)`, taken as a parameter rather than read from the
 * global so a test can drive the whole surface in-process. The spawn tests still exist
 * (an exit code is a contract of the BINARY, and nothing that imports a library can
 * observe it), but they are slow, and a fast in-process path is what makes it
 * affordable to cover every branch.
 */
export async function runPillarCli(kind: PillarKind, argv: string[]): Promise<never> {
  // FIRST, before anything can print (prrdgrep and specgrep both enter here): blocking pipe writes, exit 141 when the
  // reader hangs up, exit 2 on any other stream error.
  // Why, measured: stdio.ts (TRDD-8WYTUN2F).
  makeStdioPipeSafe(`${kind.name}grep`)
  const C = palette(Boolean(process.stdout.isTTY) && !process.env.NO_COLOR)
  const tool = `${kind.name}grep`
  // Messages that tell the reader to RUN a command print this resolved form, never the bare name: PATH may resolve
  // the bare name to another product's launcher (TRDD-L75NW63W).
  const run = toolCommand(tool)
  // `--version` ALONE answers before any flag parse or corpus lookup (TRDD-E5TV4T47): it is the frozen line the janitor
  // checks on an explicit path, so it must print exactly that one line, exit 0, even with no design/ anywhere.
  if (argv.length === 1 && argv[0] === '--version') {
    console.log(versionLine())
    process.exit(0)
  }

  // Every end that is not a success goes through `finish`, which names its class (TRDD-6J0BA0JS).
  const die = (msg: string, code: 1 | 2, errorClass: ErrorClass | 'ANSWER'): never => {
    console.error(`${tool}: ${msg}`)
    return finish(code, errorClass)
  }
  // One stderr line per refused file, each prefixed like any other diagnostic, then exit 3 (TRDD-7UVVT1Q8 S1, S14).
  // 3 = PARTIAL ANSWER: stdout holds every readable record and each refused file is named on stderr. Not 2, because
  // the tool DID run and its stdout is usable; not 0, because the answer is incomplete. trddgrep uses the same code
  // for a card whose frontmatter does not parse.
  const dieRefused = (refused: readonly string[]): never => {
    for (const r of refused) console.error(`${tool}: ${r}`)
    return finish(3, 'PARTIAL')
  }

  // Before anything reads the line: a request for the usage of a verb runs none of that verb (TRDD-YTMZIMXM). `add silver -h`
  // wrote a rule named "-h", and `init -h` created files.
  const verbs = pillarVerbs(kind.name)
  const helpOf = helpVerb(argv, verbs, PILLAR_GLOBAL_VALUED)
  if (helpOf !== undefined) {
    console.log(`usage: ${verbs.get(helpOf)?.usage.map((form) => `${run} ${form}`).join('  or  ')}`)
    process.exit(0)
  }
  correctFrom(tool, OPTIONS, [], argv)
  // FIRST of all options, so that a refusal of any other one is classed too.
  const [errorClassAsked, options] = takeSwitch(argv, '--error-class')
  askForErrorClass(errorClassAsked)

  try {
    let rest = options
    let designDirVal: string | undefined
    let limitVal: string | undefined
    ;[designDirVal, rest] = takeFlag(rest, '--design-dir')
    ;[limitVal, rest] = takeFlag(rest, '--limit')
    let scopeVal: string | undefined
    ;[scopeVal, rest] = takeFlag(rest, '--scope')

    // `--porcelain` is VALUELESS, so it cannot go through `takeFlag` (which would
    // eat the next token as its value — the exact truncated-flag bug takeFlag's own
    // comment records). One record per line, TAB-separated, path FIRST, no prose — the
    // machine-readable mode library consumers parse instead of the ranked human output
    // (TRDD-IPSNDKGM; AMOA's F1/F3 declined migrating until this existed). `takeSwitch` stops at
    // the end-of-options marker, so a `--porcelain` typed after `--` stays a positional (TRDD-5XA4KO31).
    const porcelainSwitch = takeSwitch(rest, '--porcelain')
    const porcelain = porcelainSwitch[0]
    rest = porcelainSwitch[1]
    // `--json` is VALUELESS like `--porcelain`, so it goes through `takeSwitch` for the same reason, and a `--json` typed
    // after the end marker stays a positional (TRDD-4JWNJQEE C2). Where it is refused is decided below, once `cmd` is bound.
    const jsonSwitch = takeSwitch(rest, '--json')
    const json = jsonSwitch[0]
    rest = jsonSwitch[1]

    // `--meta <key:value>` is REPEATABLE and VALUE-taking (TRDD-4JWNJQEE increment D), so it goes through `takeRepeatedFlag`, which
    // stops at the end-of-options marker: a `--meta` typed after `--` stays rule text. Taken HERE, before the edit-flag parse
    // and before the positionals are bound, so its value can never be folded into the rule text or an id. Where it is refused
    // is decided below, once `cmd` is bound.
    const metaTaken = takeRepeatedFlag(rest, '--meta')
    const metaArgs = metaTaken[0]
    rest = metaTaken[1]

    // WHY walk-up (TRDD-7KY62GNB Step 1): run from a subdirectory the tool used to look at
    // <cwd>/design only and report a missing corpus; findDesignRoot stops at the git toplevel.
    const found = designDirVal ? { rule: 'flag' as const, designDir: '', boundary: null } : findDesignRoot()
    const designDir = path.resolve(designDirVal ?? found.designDir)
    if (found.rule === 'walk-up') {
      console.error(`${tool}: corpus ${designDir} (found by walk-up from ${process.cwd()})`)
    }
    if (found.rule === 'local-walk-up') {
      console.error(`${tool}: corpus ${designDir} (found by walk-up from ${process.cwd()}, bounded at ${found.boundary})`)
    }
    const root = corpusRootFor(designDir, kind)

    const limit = limitVal === undefined ? 50 : Number(limitVal)
    if (!Number.isInteger(limit) || limit < 0) {
      throw new UsageError(`--limit takes a non-negative integer (0 = no limit), not ${JSON.stringify(limitVal)}`)
    }
    // WHY 0 (no cap) when --limit was not typed, in JSON mode only: see `printRulesJson`.
    const jsonLimit = limitVal === undefined ? 0 : limit

    const { edits: rawEdits, rest: afterEdits } = parseEditFlags(rest)
    // WHY `--path` is taken AFTER the edit-flag parse (TRDD-1GHIKENX): parseEditFlags reads each --at-line, --expect and --replace value by
    // position, so a value spelled `--path` stays that edit's value and is never taken as the flag.
    const [pathVal, withUser] = takeFlag(afterEdits, '--path')
    // `--user` is VALUELESS and is stripped before the unknown-option check, so it cannot
    // be folded into a search pattern. It asserts that the USER typed this or asked for it
    // (TRDD-RJS52J9V), the only thing that may add a GOLDEN rule: a self-declared, offline claim no code checks.
    // Read BEFORE the marker only: after it, `--user` is a positional and is searched like any other word.
    const userSwitch = takeSwitch(withUser, '--user')
    const userAuthority = userSwitch[0]
    // POSIX END OF OPTIONS (TRDD-5XA4KO31): split ONCE here, where `cmd` and the positionals are bound, so no
    // verb re-implements the rule. The FIRST marker is dropped and every token after it is a positional, even
    // one spelled `--foo` or `-x`; a SECOND marker is an ordinary positional. `markerAt` is the boundary the
    // scans below test against: an index BELOW it is in flag position, at or above it is a positional.
    // `--no-bump` is VALUELESS like `--user`: stripped here, before the positionals are bound, so it can never be folded
    // into an id, a key or a value. After the end marker it stays a positional (takeSwitch stops at the marker).
    const noBumpSwitch = takeSwitch(userSwitch[1], '--no-bump')
    const noBump = noBumpSwitch[0]
    // `--upgrade` is VALUELESS like `--no-bump` (TRDD-RY9I7EKB): stripped here so it can never be folded into a positional.
    // After the end marker it stays a positional (takeSwitch stops at the marker).
    const upgradeSwitch = takeSwitch(noBumpSwitch[1], '--upgrade')
    const upgrade = upgradeSwitch[0]
    const marked = upgradeSwitch[1]
    const markerAt = optionsEnd(marked)
    const positional = [...marked.slice(0, markerAt), ...marked.slice(markerAt + 1)]
    const cmd = positional[0] ?? 'list'
    // The verb table of THIS tool decides which verb an option belongs to (TRDD-YTMZIMXM, TRDD-XHYXGIJK: specgrep asked the table of
    // prrdgrep); a search word takes --limit and --porcelain and no other.
    const takes = (option: string): boolean => verbsWith(option, verbs).includes(cmd)
    const helpAsked = ['help', '--help', '-h'].includes(cmd)
    const target = positional[1]
    // Bare structural validation stays zero-arity unless PRRD names a card.
    const trddSelector = kind.name === "prrd" && cmd === "validate" && target !== undefined &&
      (/^(?:TRDD-)?[A-Z0-9]{8}$/i.test(target.trim()) || TRDD_KIND.isDocument(path.basename(target))) ? target : undefined
    // Again, now that the verb is known: a try: line never offers an option that this verb refuses (TRDD-S9OG7ZNH).
    const own = verbs.get(cmd)
    correctFrom(tool, helpAsked ? OPTIONS : ['--design-dir', '--error-class', '--version', '--help',
      ...(trddSelector !== undefined ? ['--json'] : own ? [...own.switches, ...own.valued, ...own.global] : ['--limit', '--porcelain'])], [], argv)
    // WHY (TRDD-CFNN5M55): silently ignoring a consumed write flag on a read verb hid typos such as
    // `prrdgrep show S7 --replace x` (exit 0, nothing written, nothing said). The parser has already
    // swallowed the flags, so refuse here, naming the ones actually present.
    if (!takes('--at-line') && rawEdits.length > 0 && !helpAsked) {
      const present = [
        rawEdits.some((e) => e.line !== undefined) ? '--at-line' : null,
        rawEdits.some((e) => e.expect !== undefined) ? '--expect' : null,
        rawEdits.some((e) => e.replace !== undefined) ? '--replace' : null,
        rawEdits.some((e) => e.expectBlank) ? '--expect-blank' : null,
      ].filter((f) => f !== null)
      throw new UsageError(`${present.join('/')} apply only to \`edit\` (got them on \`${cmd}\`)`)
    }
    // EVERY OPTION that is taken off the line before the verb is known is judged HERE (TRDD-XHYXGIJK; the CFNN5M55 class of bug above): on a
    // verb that does not use it, it was dropped with exit 0, and the call answered another question than the one asked. The --at-line
    // triples are judged above and --json below, each with words of its own. help takes any line.
    if (!helpAsked) {
      const given: [string, boolean][] = [
        ['--no-bump', noBump], ['--upgrade', upgrade], ['--meta', metaArgs.length > 0], ['--path', pathVal !== undefined],
        ['--scope', scopeVal !== undefined], ['--user', userAuthority], ['--limit', limitVal !== undefined], ['--porcelain', porcelain],
      ]
      if (trddSelector !== undefined && given.some(([, on]) => on)) throw new UsageError('validate <TRDD> accepts --design-dir and --json only')
      for (const [option, on] of given) {
        if (!on || (verbs.has(cmd) ? takes(option) : option === '--limit' || option === '--porcelain')) continue
        const owners = verbsWith(option, verbs).map((name) => `\`${name}\``)
        const where = owners.length > 0 ? `applies only to ${listed(owners)}` : `is an option of no ${tool} verb`
        throw new UsageError(`${option} ${where} (got it on \`${cmd}\`)`)
      }
    }
    // WHY parsed here and not in the `add` case: a bad entry must be refused (exit 2) before the corpus is looked up or read, so the file
    // cannot be touched by an `add` that was never going to be legal. WHY the duplicate key is refused here: the block would carry the key
    // twice, and the gate reports a duplicate only after the write was planned.
    const typedMeta: MetaEntry[] = []
    try {
      for (const raw of metaArgs) {
        const entry = parseMetaArg(raw)
        if (typedMeta.some((e) => e.key === entry.key)) throw new MetaSetError(`--meta key ${JSON.stringify(entry.key)} given twice`)
        typedMeta.push(entry)
      }
    } catch (e) {
      if (e instanceof MetaSetError) throw new UsageError(e.message)
      throw e
    }
    // JSON must not be silently ignored: it applies to PRRD rule list/show and explicit card validation, not porcelain.
    if (json && !helpAsked) {
      if (kind.name !== 'prrd') throw new UsageError(`--json applies only to prrdgrep (got it on ${tool})`)
      if (porcelain) throw new UsageError("--json and --porcelain cannot be used together: give one")
      if (trddSelector === undefined && (!takes('--json') || cmd === 'validate')) throw new UsageError(`--json applies only to \`list\`, \`show\`, or \`validate <TRDD>\` (got it on \`${cmd}\`)`)
    }
    // The spec and PRRD source views are the only read-only uses of the path flag.
    const specSourcePath = (kind.name === "spec" || kind.name === "prrd") && cmd === "show" ? pathVal : undefined
    const arg = positional[1]
    // A FIXED-COUNT verb refuses an extra positional (TRDD-WADR21A3). Measured at 0fff3dc on a fixture
    // PRRD and spec corpus: `show G1.1 extra` and `show G1.1 G2.1` printed G1.1, `lint extra`,
    // `validate extra`, `list extra` and `env extra` exited 0, and `edit <id> extra …` aimed at <id>
    // and said nothing about `extra` — every one a token the caller typed and the tool dropped while
    // reporting success. A dropped token is a could-not-run (2), trddgrep's parseVerbArgs rule.
    // Checked BEFORE the help/env early returns, or `env extra` would still pass. `add` (free rule
    // text) and the search fall-through (its tokens are JOINED into one pattern) take a variable
    // count and are not listed; `help` is not either, so `help edit` still prints the help. `--`
    // tokens are left to the unknown-option check below, which names them as options. A Map, never
    // `in` on an object: `prrdgrep toString` must stay a search (the TRDD-HDJBEYKP prototype scar).
    const FIXED_ARITY = new Map([['show', 1], ['edit', 1], ['set', 3], ['promote', 1], ['demote', 1], ['list', 0], ['lint', 0], ['validate', 0], ['env', 0], ['init', 0]])
    const arity = specSourcePath !== undefined ? 0 : trddSelector !== undefined ? 1 : FIXED_ARITY.get(cmd)
    if (arity !== undefined) {
      // Positionals in command order, whichever side of the end marker they sit on: a pre-marker `--` token is
      // still an unknown option (refused below), but a POST-marker one is a positional and counts here (TRDD-5XA4KO31).
      const extra = [...positional.slice(1, markerAt).filter((t) => !t.startsWith('--')), ...positional.slice(markerAt)].slice(arity)
      if (extra.length > 0) throw new UsageError(`unrecognised argument(s) on \`${cmd}\`: ${extra.join(' ')} — see \`${run} help\``)
    }
    // `--scope` names WHICH corpus init creates (TRDD-H4MWHRP0); the corpus a read verb uses is chosen by cwd / --design-dir.
    if (scopeVal !== undefined && scopeVal !== 'project' && scopeVal !== 'local' && scopeVal !== 'user') {
      throw new UsageError(`--scope takes project, local or user, not ${JSON.stringify(scopeVal)}`)
    }
    const scope: CorpusScope = (scopeVal as CorpusScope | undefined) ?? 'project'

    // WHY there is no write gate here: every write verb targets the CALLER's own project
    // corpus (`<cwd>/design`, or `--design-dir`), and these tools are universal — they run
    // from any project, not only the ai-maestro checkout. The former cwd-based gate was
    // removed by USER ruling (TRDD-7KY62GNB). Archive immutability, locks and --expect
    // guards are separate guards and stay.

    // `env` and `help` are EXEMPT from the corpus check, and the exemption is the
    // whole point of `env`: it explains what the tool concluded about where it is
    // running, so gating it on a corpus existing makes the diagnostic unavailable in
    // exactly the situation that prompts someone to ask for it.
    if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
      printHelp(kind, C)
      return process.exit(0)
    }
    const ofGroup = groupRefusal(designDir)
    if (ofGroup !== null && cmd !== 'env') return die(ofGroup, 2, 'RULE')
    // ---- INIT (TRDD-H4MWHRP0): bootstrap an empty PRRD. Exempt from the corpus check because creating
    // the corpus is its whole job; it runs BEFORE the LOCAL-scope write refusal and assertCorpusRoot.
    if (cmd === 'init') {
      if (kind.name !== 'prrd') {
        return die(
          `${tool} has no \`init\`: a ${kind.label} corpus has no fixed document to create. ` +
            `\`${toolCommand('prrdgrep')} init\` creates the whole design/ tree, this corpus folder included.`,
          2,
          'USAGE',
        )
      }
      // Before the end marker only: after it a `--foo` token is a positional (TRDD-5XA4KO31).
      const unknownInit = positional.slice(0, markerAt).find((t) => t.startsWith('--'))
      if (unknownInit) throw new UsageError(`unknown option ${unknownInit} — see \`${run} help\``)
      // WHY one home read here and handed to both userDesignRoot and initPrrdScope (TRDD-H4MWHRP0 review of
      // 60f5500): each reading os.homedir() on its own could compare a root of one home with the DD6 root of another.
      const home = os.homedir()
      let initDesignDir: string
      if (scope === 'user') {
        // The USER root is the resolver's answer, never a flag: two spellings of it could disagree.
        if (designDirVal) {
          throw new UsageError('--design-dir does not apply to --scope user (set PILLARS_USER_DESIGN_DIR to move the USER root)')
        }
        initDesignDir = userDesignRoot(process.env, home)
      } else if (designDirVal) {
        initDesignDir = designDir
      } else if (found.rule === 'local-scope' || found.rule === 'local-walk-up') {
        // From inside .claude/local, findDesignRoot answers the LOCAL corpus; corpusRootFor would then
        // derive a nested .claude/local/.claude/local. Refuse rather than guess the project root.
        return die(`init: ${process.cwd()} is inside .claude/local — run init from the project (or pass --design-dir <project>/design)`, 2, 'USAGE')
      } else if (found.rule === 'not-found' && found.boundary !== null) {
        // WHY the git toplevel and not <cwd>/design: from a subdirectory, a design/ created at cwd is
        // invisible to every later run from the root (the walk-up only goes UP), so it would be a corpus
        // no other invocation finds.
        initDesignDir = path.join(found.boundary, DESIGN_DIRNAME)
      } else {
        initDesignDir = designDir // cwd / walk-up: the design/ every other verb already uses; no-git: <cwd>/design
      }
      const initOfGroup = groupRefusal(initDesignDir)
      if (initOfGroup !== null) return die(initOfGroup, 2, 'RULE')
      const res = initPrrdScope(scope, initDesignDir, home)
      for (const s of res.steps) console.log(`${s.action.padEnd(26)} ${s.path}`)
      // stderr, not a step line: each warning is something that did NOT happen and the user must act on.
      for (const w of res.warnings) console.error(C.y(`${tool}: warning: ${w}`))
      if (upgrade) {
        // TRDD-RY9I7EKB: runs AFTER the normal init (which never overwrites), on the PRRD init just created or kept. The lock key and
        // the pre-write check are the ones `add` passes to insertLines, so the upgrade write is gated like any other PRRD write; the
        // corpus root is the folder holding the document, the same one `add` gets as `root`.
        const upgradeRoot = path.dirname(res.prrdPath)
        let outcome: 'upgraded' | 'kept'
        // TRDD-4ITW1FQL: upgrade is a PRRD write too, so it stamps prrd-version and updated: through the one shared function; handed in
        // because prrd-init.ts cannot import cli.ts (cycle). One clock value for the write.
        const upgradeIso = isoLocalNow()
        try {
          outcome = await upgradePrrd(res.prrdPath, {
            lockKey: documentLockKeyFor(upgradeRoot, kind, { id: '', filePath: res.prrdPath }),
            preWriteCheck: fenceGated(res.prrdPath, pillarPreWriteCheck(kind, {
              filePath: res.prrdPath,
              corpusRecords: [...walkRecords(upgradeRoot, kind)],
              userAuthority: false,
            })),
          }, (lines, inserted) => prrdFileStampEdits(kind, res.prrdPath, lines, [], upgradeIso, inserted))
        } catch (e) {
          // WHY exit 2 and the file untouched: no frontmatter means nowhere to put the record, and an unreadable record value is a broken file
          // that upgrade must not paper over; both throws precede the write.
          if (e instanceof PrrdNoFrontmatterError || e instanceof NumberRecordError) return die(e.message, 2, 'RULE')
          throw e
        }
        console.log(`${outcome.padEnd(26)} ${res.prrdPath}`)
      }
      console.log(
        C.g(`${tool}: ${scope} PRRD ready at ${res.prrdPath}`) +
          C.d(` — add a rule with \`${run} add silver "<text>"${scope === 'project' ? '' : ` --design-dir ${res.scopeDesignDir}`}\``),
      )
      return process.exit(0)
    }
    // An UNKNOWN OPTION is a could-not-run (2), never a no-match (1).
    //
    // Every `--flag` this tool understands has been stripped by now, so anything still
    // carrying a `--` prefix is a typo or a flag from another tool — and the `default:`
    // branch below would otherwise fold it into the SEARCH PATTERN and report exit 1,
    // "no record matches". That is the forbidden collapse, in the direction that lies to a
    // cspell:ignore limt (deliberate typo: the example is a mistyped flag)
    // caller: measured, `prrdgrep G1.1 --limt 5` answered "no PRRD record matches
    // caller: measured, `prrdgrep G1.1 --limt 5` answered "no PRRD record matches
    // \"G1.1 --limt 5\"" with exit 1, telling a gate that rule G1.1 does not exist because
    // the gate's own flag had a typo in it. Before the end marker only: a token after `--` is the
    // search word the caller meant, never a flag (TRDD-5XA4KO31).
    const unknown = positional.slice(0, markerAt).find((t) => t.startsWith('--'))
    if (unknown) throw new UsageError(`unknown option ${unknown} — see \`${run} help\``)
    // Below that check: env answered and dropped the option (TRDD-XHYXGIJK).
    if (cmd === 'env') {
      console.log(`corpus=${root}`)
      console.log(`corpus_rule=${found.rule}`)
      if (ofGroup !== null) console.log(`group_refused=${ofGroup}`)
      for (const line of runningCopyLines(tool)) console.log(line)
      return process.exit(0)
    }
    if (trddSelector !== undefined) {
      // A missing PRRD is not applicable only after a bound card read.
      const { validateTrddRequirements } = await import("../trdd-validation-check")
      const { id, golden, silver, inputError, exitCode } = await validateTrddRequirements(designDir, trddSelector)
      if (json) {
        console.log(JSON.stringify({ schema: 1, id, golden, silver, inputError, exitCode }))
      } else {
        if (inputError) console.error(`${tool}: validation input unavailable (${inputError})`)
        for (const [tier, result] of [["golden", golden], ["silver", silver]] as const) {
          console.log(`${tier}: ${result.outcome} (score=${result.score ?? "none"}, cutoff=${result.cutoff ?? "none"}, reason=${result.reason ?? "none"})`)
        }
        if (exitCode === 1) console.error(`${tool}: investigate the flagged tier with ${run}; this result is not approval`)
      }
      return finish(exitCode, exitCode !== 2 ? 'ANSWER' : inputError === 'stale-inputs' ? 'STALE' : id === null ? 'NOT-FOUND' : 'FAILED')
    }

    // Throws with the kind's own label on an absent or unreadable root. This is what
    // separates "the corpus is empty" from "you are not where you think you are" — a
    // distinction a tool that answered `[]` for both could never make.
    // WHY the extra line: a failed walk-up falls back to <cwd>/design, so the error alone would
    // not tell the user how far the search went.
    if (found.rule === 'not-found' && !fs.existsSync(root)) {
      console.error(`${tool}: no design/ found from ${process.cwd()} up to git toplevel ${found.boundary}`)
    }
    if (found.rule === 'local-scope') {
      console.error(`${tool}: start ${process.cwd()} is under .claude/local (LOCAL scope); no walk-up to the project design/`)
    }
    // WHY refuse writes (TRDD-18X03E6N): see the trddgrep.mjs twin.
    if (found.rule === 'local-scope' && found.boundary === null && (cmd === 'edit' || cmd === 'add' || cmd === 'set' || cmd === 'promote' || cmd === 'demote')) {
      finish(2, 'NOT-FOUND')
    }
    // WHY a PRRD-specific refusal (TRDD-H4MWHRP0): "wrong working directory, or pass --design-dir" told an
    // agent in a project with NO PRRD that it was lost, when the real state is "no rules yet" and the fix is
    // a tool verb — the rules forbid hand-creating the file, so without this hint the agent had no legal move.
    if (kind.name === 'prrd' && !fs.existsSync(root)) return die(noPrrdHint(root, found.rule), 2, 'NOT-FOUND')
    assertCorpusRoot(root, kind)
    if (specSourcePath !== undefined) {
      if (porcelain || limitVal !== undefined || userAuthority || json) {
        throw new UsageError("show --path accepts --design-dir and --path only")
      }
      // Validate the entire selected document before emitting any source lines.
      const lines = await readSpecSourceLines(root, specSourcePath, kind)
      const output = lines.map((line, i) => `${i + 1}\t${line}\n`).join("")
      await new Promise<void>((resolve, reject) => {
        process.stdout.write(output, error => {
          if (error) reject(error)
          else resolve()
        })
      })
      return process.exit(0)
    }

    switch (cmd) {
      case 'edit':
        return await runPillarEdit(kind, root, arg, rawEdits, C, tool, { userAuthority, path: pathVal })

      // TRDD-BL0W6LGY — the post-write half of the guard: the same predicate set
      // (lib/pillar/edit-guard), run over the corpus at rest. `validate` is an
      // alias so the three pillar tools share a verb name with trddgrep.
      case 'lint':
      case 'validate': {
        const { documents, records, findings } = lintPillarCorpus(root, kind)
        // NON-VACUITY IN THE TOOL: zero documents scanned is a could-not-run (2),
        // never a clean corpus — "0 errors" must mean "no rule looked" nowhere.
        if (documents === 0) {
          // WHY the init hint (TRDD-H4MWHRP0): requirements/ can exist with no PRRD.md in it.
          if (kind.name === 'prrd') return die(noPrrdHint(path.join(root, PRRD_DOCUMENT_NAME), found.rule), 2, 'NOT-FOUND')
          return die(`no ${kind.label} documents under ${root} — nothing was linted`, 2, 'NOT-FOUND')
        }
        for (const f of findings) {
          const where = `${path.relative(root, f.filePath) || path.basename(f.filePath)}:${f.line}`
          console.log(`${C.r('ERROR')} ${C.d(where.padEnd(28))} ${f.message}`)
        }
        const left = leftOut(root, kind)
        if (findings.length) {
          for (const l of left) console.error(`${tool}: ${l}`)
          console.error(`${tool}: ${findings.length} finding(s) across ${documents} document(s)`)
          return finish(1, 'ANSWER')
        }
        if (left.length) return dieRefused(left)
        console.log(C.g(`${tool}: ${documents} document(s), ${records} record(s) — clean`))
        return process.exit(0)
      }

      // ---- ADD a rule. The verb the measured workaround makes necessary (TRDD-I8UC56GZ).
      //
      // (Since TRDD-QC1CPVQ5 `edit` refuses any line break, so `add` is the ONLY create path.)
      // A PRRD rule CAN be appended with `edit` today, but only by anchoring on a NON-RULE
      // line: anchoring on the last rule — the obvious choice — is REFUSED, because
      // replacing a rule line with itself-plus-a-new-rule reads to the gate as that rule's
      // TEXT changing without a version bump. Measured. So the workaround exists, is
      // proxy-shaped, and its most natural form is a trap.
      //
      // PRRD ONLY, and specgrep is not missing anything: a SPEC clause id encodes a FAMILY
      // the author chooses (`3P-KAN-06`), so there is no next id to mint — and appending a
      // clause off a CLAUSE anchor was measured to SUCCEED there, because SPEC's guard is
      // clause-id stability and it has no version-bump clause. The trap is PRRD's alone.
      case 'add': {
        if (kind.name !== 'prrd') {
          return die(
            `${tool} has no \`add\`: a ${kind.label} id encodes a family the author chooses, so there is ` +
              `no next id to mint. Append with \`${run} edit <id> --at-line N --expect <line> --replace <line + the new one>\``,
            2,
            'USAGE',
          )
        }
        const tier = positional[1]
        const text = positional.slice(2).join(' ').trim()
        if (tier !== 'golden' && tier !== 'silver') {
          throw new UsageError(`add needs a tier — \`${run} add golden|silver "<rule text>"\``)
        }
        if (!text) throw new UsageError(`add needs the rule text — \`${run} add ${tier} "<rule text>"\``)
        if (/[\r\n\u0000-\u001f]/.test(text)) {
          return die('the rule text must be ONE line — the PRRD is a flat bullet list and a newline would split the rule in two', 2, 'USAGE')
        }
        // GOLDEN RULES COME FROM THE USER (USER, 2026-11-20, quoted on TRDD-RJS52J9V). This tool cannot
        // tell who runs it, so the check is an explicit claim by the caller: `--user` says the USER typed
        // this, or asked the caller to add this rule. Without it any agent could mint a golden rule, and
        // the tier exists to record that the USER is the source. An agent that passes `--user` for a rule
        // the USER never asked for has forged that provenance.
        if (tier === 'golden' && !userAuthority) {
          return die(
            `golden rules come from the USER — re-run with \`--user\` if you are the USER, or if the USER asked you to add this rule; a rule you derive on your own is silver: \`${run} add silver "<rule text>"\`.`,
            2,
            'RULE',
          )
        }

        // THE document, by NAME (TRDD-H4MWHRP0 follow-up to TRDD-QC1CPVQ5): a PRRD corpus holds at
        // most one document (isDocument accepts only PRRD_DOCUMENT_NAME in one zone), so counting the
        // walk was a roundabout existence test whose "found 0" said nothing about how to fix it. A
        // PRRD with zero rules (4 of 8 real ones measured) and a zero-byte PRRD.md are documents too.
        const docPath = path.join(root, PRRD_DOCUMENT_NAME)
        if (!fs.existsSync(docPath)) return die(noPrrdHint(docPath, found.rule), 2, 'NOT-FOUND')
        if (kind.source.mode !== 'per-line') return die(`${kind.label} is not a per-line pillar`, 2, 'USAGE')
        const { declarationRe, idFromMatch } = kind.source
        let newId = ''
        let newLine = ''
        let newLineNo = 0
        // The number of the new rule, carried out of the plan to the deriveEdits hook below (the hook runs after the plan, in the same lock).
        let newNumber = 0
        // The lines the plan inserts, carried to the deriveEdits hook like newNumber: they make the write real and may hold the golden rule.
        let insertedLines: string[] = []
        // THE BLOCK of the new rule (D5): the typed entries, then `created` and `updated`. WHY the clock is read HERE, once, and
        // handed to `newRuleMeta`: the two dates of a new rule must be equal, and two reads can straddle a second. WHY outside the
        // planner: the planner runs inside the lock and the time of the call is the time of the rule, not of the lock wait.
        // TRDD-4ITW1FQL pin 2: the SAME value stamps the file-level `updated:` of this write (deriveEdits below), so the two cannot differ.
        const now = isoLocalNow()
        const block = formatMetaBlock(newRuleMeta(typedMeta, now))
        // The entry the double-add guard keys on, when the caller gave one (P3). Without it the guard does not apply and the same
        // text can be added twice, as before.
        const sourceValue = typedMeta.find((e) => e.key === PRRD_META_SOURCE_KEY)?.value
        const result = await insertLines(
          docPath,
          // Planned on the bytes read INSIDE the lock, so the number and the place cannot go stale.
          (lines) => {
            // NUMBERS ARE NEVER REUSED and are unique across BOTH tiers — so the next one is one past the highest declared number
            // (and the record, below), never a count and never a gap-filler. Version starts at 1.
            // WHY the kind's own grammar over EVERY line, fenced ones included: the pre-write gate's
            // number-uniqueness check (prrdNumberLines) and lint (recordsOf) both count a declaration
            // inside a fence. Skipping fences here would mint a number that collides with a fenced
            // example, and the gate would then BLOCK add's own write.
            const maxNumber = highestDeclaredNumber(lines, declarationRe, idFromMatch)
            // WHY the record too (TRDD-RY9I7EKB): a rule number is never reused, but a deleted rule leaves no declaration for the count above to
            // count, so max(declared)+1 handed the highest deleted number out again. `highest-rule-number:` in the frontmatter is the highest number
            // ever declared; it is read on the lines of THIS locked read. A PRRD with no record (zero-byte, prose-only, older) numbers by the body alone.
            const record = readNumberRecordOrBlock(lines)
            newNumber = Math.max(maxNumber, record?.value ?? 0) + 1
            newId = `${tier === 'golden' ? 'G' : 'S'}${newNumber}.1`
            const bare = `- **${newId}** ${PRRD_RULE_DASH} ${text}`
            // WHY a text that ends with a brace group is refused: the stamped block is appended after the wording, and the parser
            // reads only the LAST group as the block, so a group the text itself ends with would silently become wording, and
            // the GRAMMAR says a rule text must not end with a block. Judged on the line as it would be written WITHOUT the new
            // block, by the two functions that already tell the cases apart (a well-formed block; a malformed one that lint
            // would flag). A group that is neither, such as `{x}`, is plain wording and lands.
            if (splitMeta(bare) !== null || metaViolations(bare).length > 0) {
              throw new UsageError(
                'the rule text ends with a brace group that reads as a metadata block — the block of a new rule is appended after ' +
                  `the text, so that group would become wording. Pass metadata entries with \`--meta <key:value>\` and end the text with something else`,
              )
            }
            newLine = `${bare} ${block}`
            // THE DOUBLE-ADD GUARD (P3), judged HERE on the lines read inside the lock: two sessions converting the same draft
            // both pass any check made before the lock, and only the one that takes the lock second sees the other's rule.
            // "Same text" is `ruleData(...).text` on both sides (the wording without id, dash or block), so a block or trailing
            // whitespace cannot hide a duplicate. Every declared rule of EITHER tier counts: a draft converted to a golden rule
            // must not come back as a silver one. The refusal throws before the write, so the file stays byte-identical.
            if (sourceValue !== undefined) {
              const newText = ruleData(newLine).text
              for (let i = 0; i < lines.length; i++) {
                const existing = declarationRe.exec(lines[i])
                if (!existing) continue
                const data = ruleData(lines[i])
                if (data.meta[PRRD_META_SOURCE_KEY] === sourceValue && data.text === newText) {
                  throw new GuardedEditError(
                    `rule ${idFromMatch(existing)} (line ${i + 1}) already has this text and ${PRRD_META_SOURCE_KEY}:${sourceValue} — nothing was added`,
                  )
                }
              }
            }
            const placed = tierInsertion(lines, tier, newLine)
            newLineNo = placed.index + placed.lines.indexOf(newLine) + 1
            insertedLines = placed.lines
            return placed
          },
          {
            lockKey: documentLockKeyFor(root, kind, { id: '', filePath: docPath }),
            // TRDD-1GCB15D1: `add` raised no record, so `highest-rule-number:` lagged the declared maximum and a rule deleted by hand in an editor
            // freed its number for the next `add`. The hook runs inside this lock, after the plan, so the record rides the SAME atomic write as the
            // inserted rule and no peer can slip between them. A PRRD with no record line gets no edit and numbers by its body alone, as before.
            deriveEdits: ({ lines }) => {
              const rec = readNumberRecordOrBlock(lines)
              // TRDD-4ITW1FQL: the file-level prrd-version and updated: ride this same write too (prrdFileStampEdits).
              return [...(rec === null ? [] : recordRaiseEdits(lines, rec, newNumber)), ...prrdFileStampEdits(kind, docPath, lines, [], now, insertedLines)]
            },
            // TRDD-7UVVT1Q8 S2: add had NO fence check — it wrote a rule into a ---js PRRD and exited 0. Judged on
            // the lines read inside the lock, like the grammar gate it wraps.
            preWriteCheck: fenceGated(docPath, pillarPreWriteCheck(kind, {
              filePath: docPath,
              corpusRecords: [...walkRecords(root, kind)],
              userAuthority,
            })),
          },
        )
        // THE MACHINE LINE (P2): with `--porcelain` stdout is exactly ONE line, the row `list --porcelain` prints for this rule, built
        // by the same `porcelainLine` so there is no third format, and the new id is read from it instead of from prose. The path is
        // the document the write landed in. Without it the two human lines stay, the second now showing the block.
        if (porcelain) {
          console.log(porcelainLine({ id: newId, zone: kind.zones[0], filePath: result.path, line: newLineNo }))
        } else {
          console.log(C.g(`added ${C.b(newId)} to the ${tier.toUpperCase()} section of ${path.relative(root, result.path) || path.basename(result.path)} (line ${newLineNo})`))
          console.log(C.d(`  ${newLine}`))
        }
        return process.exit(0)
      }

      // ---- SET one entry of a rule's metadata block (TRDD-4JWNJQEE). PRRD only: a clause of a spec has no block.
      // WHY it is built on `runPillarEdit` and not on a second write path: the lock, the compare-and-swap on the whole old
      // line, the fence refusal and the pre-write gate (golden needs --user, the block checks of the NEW line, the version
      // clause) are then the SAME code `edit` runs, so `set` can neither bypass a guard nor drift from it. The rule text and
      // the id are untouched, so the version does not change; the gate's `ruleTextOf` is what makes that legal.
      // WHY exit 1 for an unknown id: `show` and `edit` exit 1 ("no match") when the id names no record, and 2 stays "could not
      // run as asked" (a bad argument, a refused write). `set` is a write verb found by the same `findRecord`, so a caller that
      // scripts on the exit code reads "no such rule" the same way on all three verbs.
      case 'set': {
        if (kind.name !== 'prrd') {
          return die(`${tool} has no \`set\`: only a PRRD rule carries a metadata block`, 2, 'USAGE')
        }
        const setKey = positional[2]
        const setValue = positional[3]
        if (!arg || setKey === undefined || setValue === undefined) {
          throw new UsageError(`set needs an id, a key and a value — \`${run} set <id> <key> <value> [--no-bump] [--user]\``)
        }
        const rec = findRecord(root, kind, arg)
        if (!rec) return die(`no ${kind.label} record ${JSON.stringify(arg)} under ${root}`, 1, 'NOT-FOUND')
        // WHY (TRDD-YDII4J54): set is the one verb that refuses a bare number. A full id pins the version, and that pin is the
        // only staleness guard set has (it takes no --expect), so a bare number would write to whatever rule carries it now.
        // The lookup runs first so the refusal names the rule's real current id (`set 63` names S63.3), and a number two
        // declarations share is refused by findRecord itself before this line.
        const setId = kind.normalizeId(arg)
        if (kind.numberOf && kind.numberOf(setId) === setId) {
          return die(`set needs the full rule id with its version, such as ${rec.id} (a bare number pins no version)`, 2, 'USAGE')
        }
        if (isFenceRefusal(rec.parseError)) return die(rec.parseError as string, 2, 'RULE')
        let newLine: string
        // TRDD-4ITW1FQL pin 2: ONE clock value per write, used for the rule-level updated below AND handed to runPillarEdit for the
        // file-level updated: of the same write.
        const iso = isoLocalNow()
        try {
          newLine = setMetaKey(rec.text, setKey, setValue)
          // D1: any change of the block moves `updated`, unless --no-bump or the key IS `updated` (the caller named its value).
          // `created` is never touched here (D4).
          if (!noBump && setKey !== 'updated' && newLine !== rec.text) newLine = setMetaKey(newLine, 'updated', updatedStampFor(rec.text, iso))
        } catch (e) {
          if (e instanceof MetaSetError) throw new UsageError(e.message)
          throw e
        }
        if (newLine === rec.text) {
          console.log(C.d(`${rec.id}: ${setKey} is already ${setValue}; nothing written`))
          return process.exit(0)
        }
        // `edit` refuses a line break in --expect/--replace, and the `\r` of a CRLF line is one. Cut it from both: the
        // compare is a substring match and the replace touches only the matched text, so the `\r` stays where it is.
        const withoutCr = (l: string) => (l.endsWith('\r') ? l.slice(0, -1) : l)
        return await runPillarEdit(kind, root, rec.id, [{ expect: withoutCr(rec.text), replace: withoutCr(newLine) }], C, tool, { userAuthority, iso })
      }

      // ---- PROMOTE and DEMOTE (TRDD-VPOJB06N, TRDD-RJS52J9V): move ONE rule to the other tier. Golden rules come from the USER, so both need --user (checked in runPillarTierFlip).
      case 'promote':
        return await runPillarTierFlip(kind, root, 'promote', arg, C, tool, { userAuthority, porcelain })
      case 'demote':
        return await runPillarTierFlip(kind, root, 'demote', arg, C, tool, { userAuthority, porcelain })

      case 'show': {
        if (!arg) throw new UsageError(`show needs an id — try \`${run} list\``)
        const rec = findRecord(root, kind, arg)
        if (!rec) return die(`no ${kind.label} record ${JSON.stringify(arg)} under ${root}`, 1, 'NOT-FOUND')
        // TRDD-7UVVT1Q8: a record of a language-fenced file is refused before anything reaches stdout.
        if (isFenceRefusal(rec.parseError)) return die(rec.parseError as string, 2, 'RULE')
        if (json) {
          printRulesJson([rec], 0, root, tool)
        } else if (porcelain) {
          console.log(porcelainLine(rec))
        } else {
          printRecord(rec, root, C)
        }
        return process.exit(0)
      }

      // TRDD-7UVVT1Q8 S1, S14 — list and search serve EVERY readable record, then name each refused (language-fenced)
      // file on stderr and exit 3 (partial answer) if there was ANY: a partial answer never exits 0. The refusal outranks
      // the exit-1 "nothing here": a corpus whose only document was refused did not answer, so that is 3 with empty stdout.
      case 'list': {
        const { records: all, refused } = readableRecords(root, kind)
        // WHY a document even when empty (TRDD-4JWNJQEE C2): `[]` is the answer "this PRRD has no rule", which a consumer
        // must tell from "the tool failed", so it exits 0, unlike the plain listing's exit 1. A refused (language-fenced)
        // file keeps the plain contract: nothing on stdout, named on stderr, exit 3.
        if (json) {
          // WHY all-or-nothing: a consumer must never act on a partial PRRD, so one refused file means no document at all.
          if (refused.length === 0) printRulesJson(all, jsonLimit, root, tool)
          if (refused.length) return dieRefused(refused)
          return process.exit(0)
        }
        if (all.length) printRecords(all, limit, root, C, tool, porcelain)
        if (refused.length) return dieRefused(refused)
        // The root EXISTS (assertCorpusRoot passed) and holds no records. That is a
        // real answer, not a fault — but it is `1`, because a caller scripting on
        // this must not read "nothing here" as "here is everything".
        if (all.length === 0) return die(`no ${kind.label} records under ${root}`, 1, 'ANSWER')
        return process.exit(0)
      }

      default: {
        // Anything else is a SEARCH pattern — the same fall-through trddgrep uses, so
        // `prrdgrep governance` works without a verb.
        const pattern = positional.join(' ')
        const { records, refused } = readableRecords(root, kind)
        const hits = search(records, pattern, kind)
        if (hits.length) printRecords(hits, limit, root, C, tool, porcelain)
        if (refused.length) return dieRefused(refused)
        if (hits.length === 0) {
          return die(`no ${kind.label} record matches ${JSON.stringify(pattern)}`, 1, 'ANSWER')
        }
        return process.exit(0)
      }
    }
  } catch (err) {
    if (err instanceof StaleDocumentError) {
      // `STALE` first, deliberately: exit 2 also means "no corpus", so the token is
      // the only thing a retry loop can safely key on.
      console.error(`STALE ${tool}: ${err.message}`)
      return finish(2, 'STALE')
    }
    if (err instanceof GuardedEditError) {
      // `BLOCKED` is the third exit-2 class, distinct from `STALE` on purpose:
      // STALE means re-read and retry; BLOCKED means the edit itself is illegal
      // and retrying unchanged refuses identically.
      console.error(`BLOCKED ${tool}: ${err.message}`)
      return finish(2, err.errorClass)
    }
    console.error(`${tool}: could not run — ${(err as Error)?.message ?? err}`)
    if (process.env.TRDD_DEBUG) console.error((err as Error)?.stack ?? '')
    return finish(2, classOfError(err))
  }
}

/**
 * `AT LINE N REPLACE X WITH Y`, under the document's lock.
 *
 * The id resolves to a DOCUMENT and a line. For a per-line pillar the record's own
 * declaration line is the default target, so `prrdgrep edit G7 --expect old --replace
 * new` rewrites that bullet without the caller counting lines — which is both the
 * common case and the one where a hand-counted line number would silently hit the
 * wrong rule.
 */
export async function runPillarEdit(
  kind: PillarKind,
  root: string,
  id: string | undefined,
  rawEdits: ParsedEdit[],
  C: ReturnType<typeof palette>,
  tool: string,
  // Optional, so a caller with nothing to add passes 6 arguments; `userAuthority` is read by PRRD only.
  // `deriveEdits` is passed by trddgrep (its `updated:` bump, TRDD-76GAIRQV); specgrep never passes it. A PRRD gets its own hook
  // (prrdRecordEdits) whatever the caller passes: the record rides the write of every PRRD edit, so no caller can skip it.
  // `iso` (TRDD-4ITW1FQL pin 2): the clock value `set` already stamped on the rule, so the file-level updated: equals it; absent, the hook reads
  // the clock once per write.
  // `path` (TRDD-1GHIKENX): the document `edit --path` names, in place of an id. It takes the same write as an id; only the lookup differs.
  // `afterWrite` runs once the write has landed, before this function ends the process.
  opts: { userAuthority?: boolean; deriveEdits?: ReplaceOpts['deriveEdits']; iso?: string; path?: string; afterWrite?: () => void } = {},
): Promise<never> {
  if (!id && opts.path === undefined) {
    throw new UsageError(`edit needs an id or --path — \`${toolCommand(tool)} edit <id> --expect X --replace Y\`, or \`${toolCommand(tool)} edit --path <document> --at-line N --expect X --replace Y\``)
  }
  if (id && opts.path !== undefined) {
    throw new UsageError('edit takes an id or --path, not both — an id names a record, --path names a document')
  }
  if (rawEdits.length === 0) {
    throw new UsageError(`edit needs at least one --expect/--replace pair (see \`${toolCommand(tool)} help\`)`)
  }
  // WHY (TRDD-39L1CR6B): parseEditFlags already refuses --expect together with --expect-blank,
  // but runPillarEdit is exported and takes ParsedEdit objects, so a caller that builds them
  // itself never passes through that parser. The blank branch below returns without reading
  // `expect`, so an edit carrying both would skip the compare-and-swap and delete whatever
  // blank line sits there now. Refused here too, before the record lookup and the write, so
  // no caller can reach the blank branch with a stale `expect` riding along.
  rawEdits.forEach((e, i) => {
    if (e.expect !== undefined && e.expectBlank) throw new UsageError(expectBothMessage(i + 1))
  })

  // WHY (TRDD-QC1CPVQ5): a line primitive must not CREATE lines. A --replace carrying a line break
  // inserted rules through `edit` — and every declaration after the first break escaped the grammar gate
  // (number uniqueness, id grammar), which reads one physical line. PRRD only: specgrep's documented
  // append path is a multi-line --replace (it has no `add`), and trddgrep reaches this function too.
  if (kind.name === 'prrd') {
    rawEdits.forEach((e, i) => {
      for (const [flag, value] of [['--expect', e.expect], ['--replace', e.replace]] as const) {
        if (value !== undefined && /[\r\n]/.test(value)) {
          throw new GuardedEditError(
            `edit #${i + 1}: ${flag} contains a line break — \`edit\` changes ONE line and never creates one. ` +
              `To create a rule use \`${toolCommand(tool)} add golden|silver "<text>"\`.`,
          )
        }
      }
    })
  }

  // TRDD-1GHIKENX: the target is a record (an id) or the document `--path` names. Both reach the same write below; only the lookup
  // differs. A document has no declaration line to default to, so with --path each edit carries its own --at-line (checked where the
  // edits are built).
  const rec = opts.path === undefined ? findRecord(root, kind, id as string) : null
  if (opts.path === undefined && !rec) {
    console.error(`${tool}: no ${kind.label} record ${JSON.stringify(id)} under ${root}`)
    return finish(1, 'NOT-FOUND')
  }
  // TRDD-7UVVT1Q8: never write to a language-fenced file; its record was cut from the raw text. Exit 2 before any read
  // of the edit, so the bytes stay unchanged.
  if (rec && isFenceRefusal(rec.parseError)) {
    console.error(`${tool}: ${rec.parseError}`)
    return finish(2, 'RULE')
  }
  const filePath = rec ? rec.filePath : documentAtPath(root, kind, opts.path as string)

  const edits: LineEdit[] = rawEdits.map((e, i) => {
    // An omitted --at-line means "the line this record is declared on". A
    // per-document pillar has no such line, so there it is required rather than
    // defaulted — inventing line 1 would be a confident write to the wrong place.
    const line = e.line ?? rec?.line ?? undefined
    if (line === undefined) {
      throw new UsageError(rec
        ? `edit #${i + 1} needs --at-line (a ${kind.label} record spans the whole document)`
        : `edit #${i + 1} needs --at-line (--path names a whole document, which has no record line to default to)`)
    }
    if (e.expect === undefined && !e.expectBlank) {
      throw new UsageError(
        `edit #${i + 1} is missing --expect (or --expect-blank, for a line that carries no content)`,
      )
    }
    if (e.replace === undefined) throw new UsageError(`edit #${i + 1} is missing --replace`)
    // The BLANK COMPARAND (ai-maestro#183) DELETES its line, and nothing else. It
    // carries no `--expect` (there is no text to match on a blank line) and no
    // `--replace` value other than the empty one — a blank comparand with a
    // replacement would write a line the caller never read.
    if (e.expectBlank) {
      if (e.replace !== '') {
        throw new UsageError(
          `edit #${i + 1} uses --expect-blank, which only DELETES a line; it cannot replace it. ` +
            'To REPLACE a line, read it and pass its text as --expect.',
        )
      }
      if (!e.allowEmptyReplace) {
        throw new UsageError(
          `edit #${i + 1} uses --expect-blank with an empty --replace, which DELETES the line. ` +
            'An empty value is what a failed command substitution produces, so it is refused ' +
            'unless you pass --allow-empty-replace on that edit',
        )
      }
      return { line, expect: '', replace: '', expectBlank: true }
    }
    // TRDD-T27443EX — an EMPTY --replace is refused unless THIS edit carries
    // --allow-empty-replace. Why: `--replace "$(cmd)"` with a failed `cmd` yields an empty
    // string and the tool exited 0 having deleted the matched text (a TRDD line was blanked
    // that way). The check runs here, before replaceAtLines, so a refused batch never
    // reaches the write and the file stays byte-identical.
    if (e.replace.length === 0 && !e.allowEmptyReplace) {
      throw new UsageError(
        `edit #${i + 1} has an empty --replace, which deletes the matched text. An empty value is ` +
          `what a failed command substitution produces, so it is refused unless you pass ` +
          `--allow-empty-replace on that edit`,
      )
    }
    // `e.expect` is defined here: the guard above refuses an edit with no `--expect`
    // and no `--expect-blank`, and the blank branch returned already.
    return { line, expect: e.expect as string, replace: e.replace, ...(kind.name === 'trdd' ? { wholeLine: true } : {}) }
  })

  const result = await replaceAtLines(filePath, edits, {
    lockKey: documentLockKeyFor(root, kind, { id: rec?.id ?? '', filePath }),
    deriveEdits: kind.name === 'prrd' ? prrdRecordEdits(kind, filePath, opts.iso) : opts.deriveEdits,
    // TRDD-2R34M8FA — the grammar gate, judged inside the lock on the exact bytes
    // that would land (rule-id grammar, tier-wide number uniqueness, forward-only
    // versions, stable clause ids, status: legality). A refusal exits 2 as
    // `BLOCKED`, which — unlike `STALE` — does NOT mean re-read and retry: the
    // edit itself is illegal and will refuse identically on every retry.
    // TRDD-7UVVT1Q8 S2: the fence gate runs inside the lock too, so a file swapped to ---js after the check above, or
    // an edit that would itself turn line 1 into a language fence, is BLOCKED with the bytes unchanged.
    preWriteCheck: fenceGated(filePath, pillarPreWriteCheck(kind, {
      filePath,
      corpusRecords: [...walkRecords(root, kind)],
      // --user reaches the golden check (TRDD-QC1CPVQ5): edit used to modify a GOLDEN rule unasked.
      userAuthority: opts.userAuthority === true,
    })),
  })

  console.log(C.g(`edited ${path.relative(root, result.path) || path.basename(result.path)}`))
  console.log(result.diff)
  opts.afterWrite?.()
  return process.exit(0)
}

/**
 * `promote <number>` and `demote <number>` (TRDD-VPOJB06N, TRDD-RJS52J9V): flip ONE rule's letter and move its line into the other tier section, in ONE
 * locked atomic write. Golden rules come from the USER, so both verbs refuse without --user before anything is read. The rule is found by number the
 * way `show` finds a bare one. Only the letter changes: number, version, text and metadata block stay byte-identical.
 * WHY the line moves as well as the letter: a rule must sit in the section its letter names (lint flags the mismatch). The new place is the
 * one `add` gives a new rule of that tier, so the moved rule is the last rule of its new section.
 * WHY the stamps ride the write: every write that changes a byte raises prrd-version and stamps updated: (TRDD-4ITW1FQL), through the same
 * prrdFileStampEdits `add` uses. The moved line is passed to it as a deletion, so the golden-after-the-write test sees the rule leave.
 */
export async function runPillarTierFlip(
  kind: PillarKind,
  root: string,
  verb: 'promote' | 'demote',
  number: string | undefined,
  C: ReturnType<typeof palette>,
  tool: string,
  opts: { userAuthority?: boolean; porcelain?: boolean },
): Promise<never> {
  const target: 'golden' | 'silver' = verb === 'promote' ? 'golden' : 'silver'
  const refuse = (msg: string, errorClass: ErrorClass = 'RULE'): never => {
    console.error(`${tool}: ${msg}`)
    return finish(2, errorClass)
  }
  if (kind.name !== 'prrd') return refuse(`${verb} applies only to PRRD rules`, 'USAGE')
  if (!opts.userAuthority) {
    return refuse(
      `${verb} touches a GOLDEN rule, and golden rules come from the USER — re-run with \`--user\` if you are the USER, or if the USER asked you to make this change; ` +
        'otherwise ask the USER.',
    )
  }
  if (!number) throw new UsageError(`${verb} needs a rule number — \`${toolCommand(tool)} ${verb} <number>\``)
  const rec = findRecord(root, kind, number)
  if (!rec) return refuse(`no ${kind.label} rule ${JSON.stringify(number)} under ${root}`, 'NOT-FOUND')
  if (isFenceRefusal(rec.parseError)) return refuse(String(rec.parseError))
  if ((target === 'golden') === rec.id.startsWith('G')) {
    return refuse(`${rec.id} is already ${target.toUpperCase()} — nothing was changed`)
  }
  const letter = target === 'golden' ? 'G' : 'S'
  const newId = `${letter}${rec.id.slice(1)}`
  const now = isoLocalNow()
  // Set by the plan, read by the derived-edit hook that runs after it, in the same lock.
  let removedAt = -1
  let insertedLines: string[] = []
  let movedLine = ''
  let newLineNo = 0
  const result = await insertLines(
    rec.filePath,
    (lines) => {
      // The record was found before the lock, so the declaration is judged again on the lines read inside it: a file that changed
      // since the read refuses the write instead of moving some other line.
      const at = (rec.line ?? 0) - 1
      const declared = lines[at]
      const m = declared === undefined ? null : PRRD_DECLARATION_RE.exec(declared)
      if (!m || `${m[1]}${m[2]}` !== rec.id) {
        throw new GuardedEditError(
          `${rec.id} is no longer declared on line ${at + 1} — the file changed since it was read; re-run \`${toolCommand(tool)} ${verb} ${number}\`. Nothing was changed.`,
          'STALE',
        )
      }
      // The plan moves ONE line. A rule that continues on later lines would be split from them, so it is refused, not moved in part.
      const spanEnd = recordSpanEnd(lines, fencedLineMask(lines), at, (i) => PRRD_DECLARATION_RE.test(lines[i]))
      if (spanEnd > at + 1) {
        throw new GuardedEditError(
          `${rec.id} runs over lines ${at + 1}-${spanEnd}; ${verb} moves one line, and moving only the first would split the rule. ` +
            'Move the continuation lines by hand, then re-run. Nothing was changed.',
        )
      }
      movedLine = declared.replace(`**${m[1]}${m[2]}**`, () => `**${letter}${m[2]}**`)
      const placed = tierInsertion(lines, target, movedLine)
      removedAt = at
      insertedLines = placed.lines
      newLineNo = placed.index + placed.lines.indexOf(movedLine) + 1 - (at < placed.index ? 1 : 0)
      return { index: placed.index, lines: placed.lines, removeIndex: at }
    },
    {
      lockKey: documentLockKeyFor(root, kind, rec),
      deriveEdits: ({ lines }) =>
        prrdFileStampEdits(kind, rec.filePath, lines, [{ line: removedAt + 1, expect: '', replace: '', expectBlank: true }], now, insertedLines),
      // --user was checked above, so the golden check of the gate is satisfied by this verb's own claim.
      preWriteCheck: fenceGated(rec.filePath, pillarPreWriteCheck(kind, {
        filePath: rec.filePath,
        corpusRecords: [...walkRecords(root, kind)],
        userAuthority: true,
      })),
    },
  )
  if (opts.porcelain) {
    console.log(porcelainLine({ id: newId, zone: kind.zones[0], filePath: result.path, line: newLineNo }))
  } else {
    const where = path.relative(root, result.path) || path.basename(result.path)
    console.log(C.g(`${verb === 'promote' ? 'promoted' : 'demoted'} ${C.b(rec.id)} to ${C.b(newId)} — now in the ${target.toUpperCase()} section of ${where} (line ${newLineNo})`))
    console.log(C.d(`  ${movedLine}`))
  }
  return process.exit(0)
}

type PreWriteCheck = NonNullable<ReplaceOpts['preWriteCheck']>
/**
 * TRDD-7UVVT1Q8 S2 — no write verb (edit, add) may touch a language-fenced document, nor create one. Runs BEFORE the
 * kind's grammar gate, inside the document lock, on line 1 of the document: as read from DISK inside the lock, as the
 * caller's previous view holds it (prevLines) and as it would land (nextLines). Only line 1 can open a fence.
 *
 * WHY the disk read (S13): prevLines is a VIEW the caller builds, not the file. `add` hands it ALIGNED (inserted slots
 * blank), so at an index-0 insertion prevLines[0] is the blank slot, not the file's line 1. Today add reaches index 0
 * only on an empty document or before a heading on line 1, neither of which has a fence — but that is a property of
 * add's planner, not of this gate, and a future caller with another view would otherwise pass a fenced file. Reading
 * the file itself makes the gate independent of any caller's alignment. ENOENT reads as "no line 1"; any other read
 * fault throws. A refusal is a GuardedEditError: the CLI prints BLOCKED and exits 2, the file byte-identical.
 */
export function fenceGated(filePath: string, check: PreWriteCheck): PreWriteCheck {
  return (ctx, doc) => {
    let onDisk = ''
    try {
      onDisk = fs.readFileSync(filePath, 'utf8')
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') throw err
    }
    for (const first of [onDisk, ctx.prevLines[0], ctx.nextLines[0]]) {
      try {
        refuseLanguageFence(first ?? '', filePath)
      } catch (err) {
        throw new GuardedEditError((err as Error).message)
      }
    }
    check(ctx, doc)
  }
}


/**
 * The document `--path` names, as the corpus walk lists it (TRDD-1GHIKENX). The path is read relative to the cwd, or as absolute, and
 * compared by realpath with the walk's own documents, so a symlinked design/ folder (agents share one through symlinks) names the same
 * file either way. WHY the walk's path is returned and not the given one: the lock key and the pre-write gate are built from the corpus's
 * own paths. A file the walk does not list (outside the corpus, or a document of the other kind) and a missing file are refused before
 * anything is written.
 */
function documentAtPath(root: string, kind: PillarKind, given: string): string {
  const abs = path.resolve(given)
  if (!fs.existsSync(abs)) throw new UsageError(`--path ${given} does not exist`)
  const real = fs.realpathSync(abs)
  const rel = path.relative(fs.realpathSync(root), real)
  const inside = rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel)
  let alias: string | undefined
  for (const doc of walkDocuments(root, kind)) {
    // WHY ENOENT is passed over (TRDD-1GHIKENX): a walked document removed between the walk and this read is no longer in the corpus,
    // so it cannot be the file named, and a valid edit of the named file must not fail because a sibling vanished. Any other error still
    // stops the command: it is a failure to read the corpus, not a non-match.
    try {
      if (fs.realpathSync(doc.filePath) !== real) continue
      // WHY (TRDD-YBWC5FRV): atomic rename onto a file symlink replaces it; writing to the listed regular file preserves the alias.
      if (inside && fs.lstatSync(doc.filePath).isFile()) return doc.filePath
      alias ??= doc.filePath
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') continue
      throw err
    }
  }
  if (alias !== undefined) {
    throw new UsageError(`--path ${given} matches ${alias}, which resolves to ${real}; no regular ${kind.label} document is listed inside the corpus`)
  }
  throw new UsageError(`--path ${given} is not a ${kind.label} document under ${root}`)
}


/**
 * `readNumberRecord` (prrd-number-record.ts) for a write verb: a record line whose value is not a number becomes a refusal (BLOCKED, exit 2,
 * file untouched) instead of an uncaught error, because the file is the caller's to fix and the message says which line.
 */
function readNumberRecordOrBlock(lines: readonly string[]): ReturnType<typeof readNumberRecord> {
  try {
    return readNumberRecord(lines)
  } catch (err) {
    if (err instanceof NumberRecordError) throw new GuardedEditError(err.message)
    throw err
  }
}

/**
 * TRDD-4ITW1FQL — the file-level stamp of EVERY prrdgrep write that changes a byte of PRRD.md (add, edit, set, letter flip, removal,
 * init --upgrade), as derived edits: the frontmatter `updated:` becomes `iso`, the time of the write, and `prrd-version:` rises. If the
 * major is 0 and the file holds at least one golden rule after the write, the version becomes 1.0; otherwise the minor rises by 1 and the
 * major is unchanged (0.9 -> 0.10, 1.41 -> 1.42), also after every golden rule is removed. Source: the normative text of
 * rules/references/prrd-design-rules-full.md (init 0.1, first rule add 0.2, first golden add 1.0). The ONE function every PRRD write path
 * calls (add and init --upgrade through insertLines, edit and set through prrdRecordEdits).
 *
 * WHY the tool and not the editor: no write moved either field before, so a PRRD with 62 golden rules still read 0.1 and the updated
 * of its init; a stamp the write derives cannot be forgotten. WHY derived edits: they ride the same lock, compare-and-swap, pre-write
 * gate and ONE atomic write as the change, so a refused write moves neither field. Same shape as trddgrep's updatedBumpEdits
 * (lib/trdd-store.ts, TRDD-76GAIRQV).
 * WHY integer arithmetic on the raw line: a YAML parser reads an unquoted 1.10 as the float 1.1. Only the value is replaced, so quotes
 * and a trailing \r stay.
 * WHY `inserted`: insertLines hands the hook no caller edit, so the lines an insertion adds are what makes its write real, and a golden
 * add's own rule is what makes the file golden after the write.
 * WHY the caller wins on its own line (pin 4): an edit that targets the line, or rewrites a frontmatter line into one, has chosen that
 * field's value, so that field is neither parsed, refused nor bumped, and a malformed version stays repairable by `edit`.
 * WHY a missing or malformed line refuses instead of being fixed here: inserting a line would shift the line numbers the caller read,
 * and a guessed version is a wrong one; `init --upgrade` adds the missing lines. The language-fence refusal is checked first, so a
 * ---js file is refused as such and never sent to init --upgrade.
 * WHY every line counts for "golden": the same grammar loop `add` numbers by and the pre-write gate counts, fenced lines included.
 */
export function prrdFileStampEdits(
  kind: PillarKind,
  filePath: string,
  lines: readonly string[],
  edits: readonly LineEdit[],
  iso: string,
  inserted: readonly string[] = [],
): LineEdit[] {
  if (kind.source.mode !== 'per-line') throw new Error('PRRD kind is not a per-line pillar')
  const { declarationRe, idFromMatch } = kind.source
  const noCr = (l: string) => (l.endsWith('\r') ? l.slice(0, -1) : l)
  // The text of a caller-edited line after the write, computed exactly as replaceAtLines does; null for a deleted or past-the-end line.
  const afterOf = (e: LineEdit): string | null => {
    const before = lines[e.line - 1]
    return before === undefined || e.expectBlank ? null : before.replace(e.expect, () => e.replace)
  }
  // A stale edit (past the end) changes nothing here; PASS 1 of replaceAtLines refuses it anyway.
  const changes = inserted.length > 0 || edits.some((e) => lines[e.line - 1] !== undefined && (e.expectBlank || afterOf(e) !== lines[e.line - 1]))
  if (!changes) return []
  const close = frontmatterClose(lines)
  const indexOfKey = (key: string) => {
    for (let i = 1; i < close; i++) if (noCr(lines[i]).startsWith(key)) return i
    return -1
  }
  const callerOwns = (key: string, index: number) =>
    edits.some((e) => e.line - 1 === index || (e.line - 1 > 0 && e.line - 1 < close && noCr(afterOf(e) ?? '').startsWith(key)))
  const refusal = (what: string): GuardedEditError => {
    try {
      refuseLanguageFence(lines[0] ?? '', filePath)
    } catch (err) {
      return new GuardedEditError((err as Error).message)
    }
    return new GuardedEditError(
      `${what} — every prrdgrep write raises prrd-version and stamps updated: in the PRRD frontmatter. Run \`${toolCommand('prrdgrep')} init --upgrade\` ` +
        `to add a missing line; fix a malformed one with \`${toolCommand('prrdgrep')} edit <id> --at-line N\` (an edit of that line keeps your value). Nothing was changed.`,
    )
  }
  const stamps: LineEdit[] = []

  const versionAt = indexOfKey(PRRD_VERSION_KEY)
  if (!callerOwns(PRRD_VERSION_KEY, versionAt)) {
    if (versionAt < 0) throw refusal(`the PRRD has no ${PRRD_VERSION_KEY} line in its frontmatter`)
    const line = noCr(lines[versionAt])
    const m = /^prrd-version:( *)(["']?)(\d+)\.(\d+)\2( *)$/.exec(line)
    if (!m) throw refusal(`line ${versionAt + 1} of the PRRD reads ${JSON.stringify(line)}: ${PRRD_VERSION_KEY} must be <digits>.<digits>, quotes allowed`)
    const [, space, quote, major, minor, trail] = m
    // Golden after the write: the lines as they will read (edited, deleted ones gone) plus the inserted ones.
    const after = lines.flatMap((l, i) => {
      const e = edits.find((x) => x.line === i + 1)
      if (!e) return [l]
      const a = afterOf(e)
      return a === null ? [] : [a]
    })
    const golden = [...after, ...inserted].some((l) => {
      const d = declarationRe.exec(l)
      return d !== null && idFromMatch(d).startsWith('G')
    })
    const next = BigInt(major) === 0n && golden ? '1.0' : `${major}.${BigInt(minor) + 1n}`
    stamps.push({ line: versionAt + 1, expect: line, replace: `${PRRD_VERSION_KEY}${space}${quote}${next}${quote}${trail}` })
  }

  const updatedAt = indexOfKey(PRRD_UPDATED_KEY)
  if (!callerOwns(PRRD_UPDATED_KEY, updatedAt)) {
    if (updatedAt < 0) throw refusal(`the PRRD has no ${PRRD_UPDATED_KEY} line in its frontmatter`)
    const line = noCr(lines[updatedAt])
    // Always matches: the value is whatever sits after the key, its quotes kept.
    const m = /^updated:( *)(["']?)(.*?)\2( *)$/.exec(line) as RegExpExecArray
    const next = `${PRRD_UPDATED_KEY}${m[1] || ' '}${m[2]}${iso}${m[2]}${m[4]}`
    if (next !== line) stamps.push({ line: updatedAt + 1, expect: line, replace: next })
  }
  return stamps
}

/**
 * The `deriveEdits` hook of `prrdgrep edit` (TRDD-RY9I7EKB): when an edit REMOVES a rule declaration, the same write raises
 * `highest-rule-number:` to the highest number the file declares, so the removed number is never handed out again by `add`.
 *
 * WHY a derived edit and not a second write: the hook runs INSIDE replaceAtLines' lock on the bytes it just read, so the record rides
 * the same lock, compare-and-swap, pre-write gate and ONE atomic write as the deletion. A second read-modify-write could be raced by
 * a peer `add` between the two, or leave the deletion done and the record not (a crash between them).
 * WHY only a removal is judged: an edit that keeps a declaration (a version bump, a promote) frees no number, so it must not need a
 * record and must not throw on a malformed one (that file has to stay repairable by `edit`). WHY a PRRD with no record refuses the
 * removal: with nowhere to keep the number, the deletion would silently make it reusable; `init --upgrade` creates the record.
 * WHY the highest number counts EVERY line, fenced included: the shape of the `add` loop and of the gate's number-uniqueness check.
 */
function prrdRecordEdits(kind: PillarKind, filePath: string, fixedIso?: string): NonNullable<ReplaceOpts['deriveEdits']> {
  if (kind.source.mode !== 'per-line') throw new Error('PRRD kind is not a per-line pillar')
  const { declarationRe, idFromMatch } = kind.source
  const recordEdits: NonNullable<ReplaceOpts['deriveEdits']> = ({ lines, edits }) => {
    let removedId: string | null = null
    for (const e of edits) {
      const before = lines[e.line - 1]
      if (before === undefined) continue // past the end: PASS 1 of replaceAtLines reports it as STALE
      const was = declarationRe.exec(before)
      if (!was) continue
      // The text after the edit, computed exactly as replaceAtLines does (first occurrence, replacer function so `$&` stays literal).
      const after = e.expectBlank ? '' : before.replace(e.expect, () => e.replace)
      if (!declarationRe.exec(after)) {
        removedId = idFromMatch(was)
        break
      }
    }
    if (removedId === null) return []
    const record = readNumberRecordOrBlock(lines)
    if (record === null) {
      throw new GuardedEditError(
        `removing rule ${removedId} from a PRRD without ${HIGHEST_RULE_NUMBER_KEY.slice(0, -1)} would let its number be reused — ` +
          `run \`${toolCommand('prrdgrep')} init --upgrade\` first. Nothing was changed.`,
      )
    }
    const bodyMax = highestDeclaredNumber(lines, declarationRe, idFromMatch)
    return recordRaiseEdits(lines, record, Math.max(record.value, bodyMax))
  }
  return (ctx) => {
    // TRDD-4ITW1FQL pin 2: ONE clock value per write, read once here (or handed in by `set`), so the rule-level updated a version raise
    // stamps and the file-level updated: of the same write are equal; two reads could straddle a second.
    const iso = fixedIso ?? isoLocalNow()
    return [...recordEdits(ctx), ...updatedStampEdits(kind, ctx.lines, ctx.edits, iso), ...prrdFileStampEdits(kind, filePath, ctx.lines, ctx.edits, iso)]
  }
}

/**
 * The folded edits that stamp `updated` on every rule an `edit` raises the version of (TRDD-IU6HDHQY): the version rose and the caller
 * left that rule's `updated` value as it was, so the same write sets it to the time of the write (`iso`, read once per write by the caller, TRDD-4ITW1FQL; the clock `set` and `add`
 * read). `created` is untouched here, and the gate (stampViolations) refuses a caller that changes it.
 *
 * WHY a hook and not a refusal of "bump updated yourself": a caller cannot know the time of the write, and a refusal would make every
 * version bump a two-step the caller can get wrong, while a stamp the same lock derives cannot be forgotten, raced, or made up.
 * WHY a FOLDED edit (LineEdit.fold): the rule line is the line the caller is already editing, so the stamp is applied to the text the
 * caller's edit produced, inside the same lock, compare-and-swap, pre-write gate and atomic write.
 * WHY only a block that already holds `updated`, unchanged by the caller: a caller that names a new `updated` has decided its value, and
 * a rule with no block or no `updated` has no stamp to move (stamping the missing ones is TRDD-3TNC3ENS's, not this edit's).
 * WHY the number must be the same: a promote or demote keeps number and version, and a different number is refused by the gate anyway.
 */
function updatedStampEdits(kind: PillarKind, lines: readonly string[], edits: readonly LineEdit[], iso: string): LineEdit[] {
  if (kind.source.mode !== 'per-line') throw new Error('PRRD kind is not a per-line pillar')
  const { declarationRe, idFromMatch } = kind.source
  const partsOf = (m: RegExpExecArray) => idFromMatch(m).slice(1).split('.').map(Number)
  const stamps: LineEdit[] = []
  for (const e of edits) {
    const before = lines[e.line - 1]
    if (before === undefined || e.expectBlank) continue // past the end is STALE in PASS 1; a deletion has no version
    const was = declarationRe.exec(before)
    if (!was) continue
    const after = before.replace(e.expect, () => e.replace)
    const now = declarationRe.exec(after)
    if (!now) continue
    const [wasNumber, wasVersion] = partsOf(was)
    const [nowNumber, nowVersion] = partsOf(now)
    if (nowNumber !== wasNumber || nowVersion <= wasVersion) continue
    const wasUpdated = splitMeta(before)?.entries.find((m) => m.key === 'updated')
    const nowUpdated = splitMeta(after)?.entries.find((m) => m.key === 'updated')
    if (!wasUpdated || !nowUpdated || nowUpdated.value !== wasUpdated.value) continue
    stamps.push({ line: e.line, expect: after, replace: setMetaKey(after, 'updated', updatedStampFor(before, iso)), fold: true })
  }
  return stamps
}

/**
 * Every readable record of the corpus, plus the refusal of every language-fenced document in it (TRDD-7UVVT1Q8). Such a
 * document never executed (TRDD-COME41V8) but its records were cut from the RAW text, frontmatter included, so none of
 * them is served; the caller prints the readable ones, names each refused file on stderr and exits 3 (S1, S14). Walks
 * DOCUMENTS, not records, so a fenced document that declares no record is still refused, never silently skipped.
 */
function readableRecords(root: string, kind: PillarKind): { records: PillarRecord[]; refused: string[] } {
  const records: PillarRecord[] = []
  const refused = leftOut(root, kind)
  for (const doc of walkDocuments(root, kind)) {
    if (isFenceRefusal(doc.parseError)) refused.push(doc.parseError as string)
    else records.push(...recordsOf(doc, kind))
  }
  return { records, refused }
}

/** One line for each linked folder of the corpus, which is not read (TRDD-CQ13W3P2). */
function leftOut(root: string, kind: PillarKind): string[] {
  return linkedFolders(root, kind).map((dir) => `${dir} is a linked folder and was not read, because a link can lead out of the corpus`)
}

/** id-exact beats id-prefix beats text. Ties keep corpus order, which is sorted. */
function search(all: PillarRecord[], pattern: string, kind: PillarKind): PillarRecord[] {
  if (!pattern) return all
  const needle = pattern.toLowerCase()
  const wantId = kind.normalizeId(pattern)
  const scored: Array<{ rec: PillarRecord; score: number }> = []
  for (const rec of all) {
    const id = kind.normalizeId(rec.id)
    let score = 0
    if (id === wantId) score = 3
    else if (id.includes(wantId) && wantId) score = 2
    // The later lines count too (TRDD-3RM68BZO). Joined by a space, so a phrase that the text wraps in its middle is found.
    else if ([rec.text, ...(rec.more ?? [])].map((line) => line.trim()).join(' ').toLowerCase().includes(needle)) score = 1
    if (score) scored.push({ rec, score })
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.rec)
}

/**
 * The `--porcelain` record line: `path<TAB>id<TAB>line<TAB>zone`. The field ORDER is the
 * contract (path FIRST, per TRDD-IPSNDKGM) — documented in help, changed only additively.
 * The path is ABSOLUTE, because a library consumer's cwd is anywhere.
 * WHY Pick and not PillarRecord (TRDD-4JWNJQEE increment D): `add` prints the row of a rule it has just written, which no walk has
 * read yet, so it has these four fields and no record; faking the rest of a record would be a second description of one.
 * The row stays ONE format, built here for `list`, `show` and `add` alike.
 */
function porcelainLine(rec: Pick<PillarRecord, 'filePath' | 'id' | 'line' | 'zone'>): string {
  return [rec.filePath, rec.id, rec.line ?? '', rec.zone].join('\t')
}

function printRecords(
  recs: PillarRecord[],
  limit: number,
  root: string,
  C: ReturnType<typeof palette>,
  tool: string,
  porcelain = false,
): void {
  const shown = limit === 0 ? recs : recs.slice(0, limit)
  for (const rec of shown) {
    if (porcelain) {
      console.log(porcelainLine(rec))
      continue
    }
    const where = `${path.relative(root, rec.filePath) || path.basename(rec.filePath)}:${rec.line ?? '-'}`
    console.log(`${C.c(rec.id.padEnd(10))} ${C.d(where.padEnd(28))} ${rec.text.trim()}`)
  }
  // A silent cap reads as "that was everything". What was dropped, and how to see it.
  // In porcelain mode the note goes to STDERR: stdout is the machine contract, and a
  // consumer must still learn the listing was capped.
  if (limit > 0 && recs.length > limit) {
    const note = `  … +${recs.length - limit} more not shown (${toolCommand(tool)} --limit 0)`
    if (porcelain) console.error(note)
    else console.log(C.y(`  … +${recs.length - limit} more not shown`) + C.d(` (${toolCommand(tool)} --limit 0)`))
  }
}

/**
 * `list --json` and `show <id> --json` (TRDD-4JWNJQEE C2): ONE JSON document, `{"schema": 1, "records": [...]}`, and nothing
 * else on stdout, so a consumer (the converter mod) reads the rules as data instead of parsing a rule line itself.
 * WHY every field comes from `ruleData` (prrd-meta.ts) and the record: that is the one reader of a rule line, shared with
 * lint and the edit gate. WHY `limit` is 0 unless the caller typed --limit: the plain listing caps at 50 so a terminal is
 * not flooded, but a data consumer that silently got the first 50 rules would act on a partial PRRD; an explicit --limit is
 * still honoured and says what it dropped on stderr, like --porcelain. WHY `schema`: the document shape may grow, and a
 * consumer can then refuse a version it does not know instead of misreading it.
 */
function printRulesJson(recs: PillarRecord[], limit: number, root: string, tool: string): void {
  const shown = limit === 0 ? recs : recs.slice(0, limit)
  const records = shown.map((rec) => {
    const { tier, number, version, text, meta } = ruleData(rec.text)
    // WHY relative to the corpus root, the form `show` prints in its place line: the document may be passed on by the converter, and an
    // absolute path would carry the home folder and the project location with it.
    const where = path.relative(root, rec.filePath) || path.basename(rec.filePath)
    // WHY `lines` (TRDD-4JWNJQEE increment E): `text` is the first line of the rule only, and the converter compares a new rule with
    // the `text` of existing ones, so a rule that continues on later lines would be judged by a cut wording and a merge would leave
    // the old continuation lines under a rewritten first line. `lines` says how many lines of the file the rule spans (1 when it is
    // alone); see `recordSpanEnd` for the span and its accepted limit (prose after the last rule of a section counts as part of it).
    return { id: rec.id, tier, number, version, text, meta, line: rec.line, lines: 1 + (rec.more?.length ?? 0), path: where }
  })
  console.log(JSON.stringify({ schema: 1, records }, null, 2))
  if (limit > 0 && recs.length > limit) console.error(`  … +${recs.length - limit} more not shown (${toolCommand(tool)} --limit 0)`)
}

function printRecord(rec: PillarRecord, root: string, C: ReturnType<typeof palette>): void {
  console.log(C.b(rec.id))
  console.log(C.d(`${path.relative(root, rec.filePath) || path.basename(rec.filePath)}:${rec.line ?? '-'}`))
  console.log('')
  console.log(rec.text)
  for (const line of rec.more ?? []) console.log(line)
  // TRDD-4JWNJQEE: one `key: value` row per metadata entry, after the line, in written order. WHY only here: `show` is the
  // human view of one record, and the block is already visible in `rec.text`; the rows make each entry greppable. `list`,
  // search and `--porcelain` print one line per record whose fields are a contract (porcelainLine), so they stay unchanged.
  for (const { key, value } of rec.meta ?? []) console.log(`${key}: ${value}`)
}

function printHelp(kind: PillarKind, C: ReturnType<typeof palette>): void {
  const t = `${kind.name}grep`
  // Every command line below is something the reader is told to RUN, so it prints the resolved form, not the bare
  // name PATH may point at another product (TRDD-L75NW63W). Prose that merely NAMES a tool keeps the bare name.
  const cmd = toolCommand(t)
  // WHY no rule is cited (TRDD-GU5IJEI2, replacing the wording of TRDD-H4MWHRP0 that named a rule of another
  // project): a project that runs these tools may have no PRRD at all, so the help states what the tool is for
  // and nothing else.
  console.log(`
${C.b(t)} — query and EDIT the ${kind.label} corpus (offline; no server)

  ${C.y('This tool is the supported way to read and write these files.')}
  Every write to a ${kind.label} goes through this
  tool. Hand edits (an editor, sed, a heredoc, a redirection) are forbidden — they
  bypass the document lock, the staleness guard and the pre-write field gate. If a
  verb you need is MISSING, FILE that as a TRDD; do not work around it. The sibling
  tools are trddgrep, prrdgrep and specgrep. kanbangrep lists the TRDDs of all projects.

  ${C.c(`${cmd}`)}                      every ${kind.label} record, by its first line
  ${C.c(`${cmd} show <id>`)}            one record with all its lines, and where it lives${kind.name === 'prrd' ? ' (a rule number alone, 58, is accepted)' : ''}
  ${kind.name === "spec" || kind.name === "prrd" ? `${C.c(`${cmd} show --path <file>`)}   numbered source lines of the whole document, prose included (each line as number TAB text; no record ID needed)\n  ` : ""}${C.c(`${cmd} <pattern>`)}            ranked search over id and text, all lines of a record included

  ${C.c('-h, --help')}            behind a verb: the usage of that verb, and nothing else happens (behind -- it is a word)
  ${C.c('--error-class')}         on any verb: a refusal ends with one more line on stderr, error-class: <CLASS>,
      where CLASS is ${ERROR_CLASSES.join(', ')}. The same with
      THREEP_ERROR_CLASS=1. No match and findings (exit 1) are answers and print no class.
  ${C.c('--porcelain')}           machine-readable: one record per line, TAB-separated
      fields, in this order (additive-only contract): path (absolute) · id ·
      line (empty when per-document) · zone. No prose on stdout; a capped
      listing says so on stderr. Exit codes: 0 match · 1 none · 2 could-not-run ·
      3 partial answer.
      A document whose frontmatter fence names a language (---js and kin) is never
      served: list and search print every OTHER record, name each refused file on
      stderr, and exit 3 — a partial answer never exits 0 (every document refused:
      empty stdout, exit 3). show and edit refuse such a file outright (exit 2). The
      tools never edit a language-fenced file, so it can only be fixed BY HAND: turn
      its opening fence into a bare --- holding YAML.${kind.subfolders ? `
      Subfolders are read too. A LINKED folder is not, because a link can lead out of the
      corpus: list, search and lint name it on stderr and exit 3 (lint: 1 with findings).` : ''}

  ${C.c(`${cmd} edit <id> --expect X --replace Y`)}
  ${C.c(`${cmd} edit <id> --at-line N --expect X --replace Y`)}
      AT LINE N, REPLACE X WITH Y — under the document's lock. If X is not at
      line N the document changed since you read it and the edit is BLOCKED.
      Omit --at-line to target the record's own declaration line.
      Repeat the triple for a batch; a batch is ALL-OR-NOTHING.
      An empty --replace is refused (a failed $(...) yields one); to delete the matched text
      on purpose, put --allow-empty-replace after THAT edit's --replace (before the next edit
      opens). It takes no value.
      A BLANK line has no text to match, so --expect cannot name it; --expect-blank
      names that comparand instead (the line must carry NO CONTENT) and DELETES the
      line, leaving the document shorter rather than leaving an empty line behind.
      It takes no value, follows THAT edit's --at-line, and needs --allow-empty-replace
      on the same edit.
  ${C.c(`${cmd} edit --path <document> --at-line N --expect X --replace Y`)}
      The same write on a document with no indexed record (bold spec clauses, PRRD prose). --path names
      the document, relative to the cwd or absolute, which this corpus must list; --at-line is required.
      The target must be a regular document listed inside the corpus; symlink aliases remain unchanged.
${kind.name === 'prrd' ? `
  ${C.c(`${cmd} init [--scope project|local|user] [--upgrade]`)}
      CREATE an empty PRRD where none exists — run it FIRST in a project with no
      PRRD.md or no design/ folder at all. Creates the scope's design/ tree
      (requirements, specs, proposals, tasks, archived) and requirements/PRRD.md with
      NO rules, only the GOLDEN and SILVER headings add writes under. Until a rule
      is added the project has no project rules; init needs no --user (it adds none).
      project (default): <git toplevel>/design · local: <project>/.claude/local/design
      (also makes sure .claude/local/ is gitignored) · user: ~/.claude/3-pillars/design
      (both levels created as needed), or design/ under PILLARS_USER_DESIGN_DIR's parent
      (refused when that parent is absent). Prints the project-id it derived from the
      folder name. Never overwrites: what exists is kept
      byte-identical and reported; a re-run exits 0.
      --upgrade adds highest-rule-number, prrd-version and updated: to an existing PRRD that lacks them, and raises a record
      below the highest declared number to it; a record line whose
      value is not a non-negative integer is refused with exit 2 and the file is untouched.
  ${C.c(`${cmd} add golden|silver "<text>" [--user] [--meta <key:value>]... [--porcelain]`)}
      CREATE a new rule — the only way to add one (edit changes ONE existing line and
      refuses a --expect/--replace carrying a line break). The next number is one past the
      highest declared number and the highest-rule-number record, so a deleted number is
      never handed out again; version .1, placed at the end of the tier's
      section (before its --- or next ## heading, or at end of file); a missing tier
      heading is created. GOLDEN rules come from the USER: add golden needs --user (you
      are the USER, or the USER asked for this rule), and so does every edit, promote
      (S->G) or demote (G->S) that touches a golden rule. In a project where the
      requirements-drafts mod converts saved drafts, the mod also adds, updates or removes
      golden rules from a draft of the USER. SILVER rules are the ones an agent derives on
      its own: the rules and safeguards a golden rule needs to work. To CHANGE a rule,
      edit it and bump its version (S9.1 -> S9.2); never fold a new rule into it.
      --meta <key:value> (repeatable) writes one entry of the metadata block in the same
      write; it splits at the FIRST colon, so a value may hold colons (a date); a key or
      value outside the block grammar, a key given twice and a bad value of a known key
      (true/false, a real date) are refused with exit 2 and nothing written. The block is
      the entries in the order typed, then created, then updated, both set to the local
      time of the call (one clock read); a created or updated given with --meta is kept
      where typed and not stamped again, but an updated earlier than the created of the
      same block is refused (exit 2, nothing written): a past updated typed alone is earlier
      than the created stamped now, so an import names created too. After the end marker
      --meta is rule text. A text
      that itself ends with a {key:value} block, well-formed or malformed, is refused (exit
      2): pass the entries with --meta. A text that ends with another brace group such as
      {x} is wording and lands.
      When --meta gives source-draft:<id>, add refuses (exit 2, nothing on stdout, nothing
      written) a rule of EITHER tier that has the same source-draft value and the same text
      (the wording without id, dash or block); stderr names the existing id and its line. The
      check runs inside the document lock, so two sessions adding the same rule end with one
      rule. Without source-draft the same text may be added twice.
      --porcelain: stdout is exactly ONE line, the row of the new rule as list --porcelain
      prints it (path · id · line · zone, TAB-separated, nothing else); without it add prints
      two human lines. --json is refused on add.
  ${C.c(`${cmd} set <id> <key> <value> [--no-bump] [--user]`)}
      Set ONE entry of the rule's metadata block, the {key:value, key:value} at the end of its line
      (created, updated, implemented, converted-to-trdd, need-specs, specs-written, any other
      lowercase kebab-case key). Replaces the value, appends the key, or creates the block. The
      rule text, its id and its version do not change. Unless --no-bump (or the key is updated) it
      also sets updated to the local time now, or to created when that is later; created is never
      invented and never changed once present. A golden rule needs --user. Same lock, same
      staleness guard and same gate as edit.
  ${C.c(`${cmd} promote <number> [--user] [--porcelain]`)}
  ${C.c(`${cmd} demote <number> [--user] [--porcelain]`)}
      Move ONE rule to the other tier: promote makes a SILVER rule GOLDEN, demote makes a GOLDEN rule SILVER. The letter
      changes and the line moves to the end of the other tier's section, in one locked write; the number, version, text
      and metadata block do not change. Golden rules come from the USER, so both need --user
      (exit 2 without it, nothing written).
      A bare number names the one rule that carries it. Refused with exit 2 and nothing written: an unknown number, a rule
      already in the target tier, a rule that runs over several lines (only its first line would move).
  ${C.c(`${cmd} list --json`)}
  ${C.c(`${cmd} show <id> --json`)}
      The rules as data: ONE JSON document on stdout and nothing else there, {"schema": 1, "records": [...]}.
      One record per rule, in file order: id, tier (golden or silver), number, version (integers), text (the
      wording alone: no id, no dash, no metadata block, no trailing spaces), meta (the block's entries by key,
      every value a string as written; {} when the rule has none), line, lines (how many lines of the file the rule spans,
      1 or more), path (relative to the corpus root, as show prints it). list --json with no rule prints an empty
      records array and exits 0;
      show --json of an unknown id exits 1 with nothing on stdout. Every rule is printed unless
      --limit N is given. A rule that spans several lines gives its first line as text; lines says how many it spans:
      from its declaration line to the last non-blank line before the next rule, heading or --- divider, so prose
      after the last rule of a section counts as part of that rule. Refused with
      exit 2 together with --porcelain. The card validation form has its own JSON result.
      ${C.c(`${cmd} validate <TRDD ID or file path> [--json]`)}
      Report Golden and Silver outcomes separately, with score, cutoff and reason.
      Nonempty tiers are indeterminate when no classifier is configured.
      Exit 0 clear or not applicable · 1 flagged · 2 indeterminate or could not run.
      A result is not approval. Bare validate still checks PRRD structure.
` : ''}

  ${C.c(`${cmd} lint`)}                 grammar + uniqueness over the whole corpus
      (alias: validate) — the same predicates the edit gate enforces pre-write.${kind.name === 'prrd' ? `
      Two findings refuse no write: a created later than now, and a highest-rule-number
      below the highest declared number (init --upgrade raises it).` : ''}
      0 clean · 1 findings · 2 could not run (an EMPTY corpus is a 2, not a clean).

  ${C.c(`${cmd} env`)}                  which corpus this is, and why
  ${C.d('  --design-dir <p>       point at another project')}
  ${C.d('  --limit N              cap list/search output (0 = no limit)')}
  ${C.c(`${cmd} --version`)}            prints 3-pillars-tasks-management <version>; it must be the only
  ${C.d('  argument: next to any other it is an unknown option (exit 2)')}

${C.d('exit: 0 answered · 1 nothing matched · 2 could not run (a stale edit prints STALE —')}
${C.d('      re-read and retry; an illegal edit prints BLOCKED — retrying refuses identically) ·')}
${C.d('      3 partial answer: list/search printed every readable record and named each refused file')}
${C.d('      on stderr (all of them refused: empty stdout, still 3)')}
`)
}
