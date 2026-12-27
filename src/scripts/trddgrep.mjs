#!/usr/bin/env node
/**
 * trddgrep — the offline query surface over the TRDD corpus.
 *
 * NAMED BY LAW, not by taste (USER, 2026-07-30): every corpus tool is
 * `<document type>grep` — memgrep, trddgrep, prrdgrep, specgrep. This file was called
 * `greptrdd` for its whole life, i.e. the two words backwards, and that alone made it
 * unreachable. The janitor's agent reasoned "memgrep exists for the memory corpus, so
 * trddgrep exists for the TRDD corpus", searched for exactly that name, and found
 * nothing — while the tool it wanted sat right here under a reversed one. So do not
 * "tidy" this back: a tool whose name cannot be GUESSED from the corpus it reads is not
 * installed, whatever the filesystem says (TRDD-217AYEOT).
 *
 * The memgrep of the task board. memgrep answers "have we hit this before?" from a
 * SYMPTOM; trddgrep answers "what is the state of this work, and what is holding it
 * up?" from an id, a word, or nothing at all.
 *
 * WHY IT EXISTS, given three TRDD tools already do:
 *   lib/trdd-store.ts   — the ONE owner of "what is a TRDD" (parse, list, search)
 *   lib/trdd-graph.ts   — the ONE owner of the edges + invariants (cycle, gates)
 *   scripts/trdd-doctor — HEALTH: lint the corpus, repair what is derivable
 *   trddgrep            — QUERY: read the corpus. This file. It COMPOSES the two
 *                         libraries above and OWNS NOTHING. Adding a fourth parser or
 *                         a second cycle detector would create a second truth — which
 *                         is exactly the bug the doctor was built to catch, and which
 *                         the doctor itself committed by not looking first.
 *
 * It needs NO SERVER: trddgrep reads and writes the card files directly, so it works in a cold repo, in CI, and
 * in an agent's tmux pane at 3am when no dashboard is running.
 *
 * THE CENTRAL QUERY IS `why`. Timing is noise — how long a card has waited says nothing.
 * ORDER is everything: a card is workable, or it is waiting on something, and that
 * something is waiting on something. `why` walks that chain to its ROOT — the thing
 * that, if it moved, would move everything behind it. A column list cannot show you
 * that, and neither can an age.
 *
 *   trddgrep                     the board
 *   trddgrep next                what is workable RIGHT NOW, ranked by what it frees
 *   trddgrep why <id>            the transitive blocker chain, down to the root cause
 *   trddgrep unblocks <id>       what finishing this would free
 *   trddgrep roots               every root cause on the board — the whole critical path
 *   trddgrep show <id>           the card + its STATE block (authoritative on resume)
 *   trddgrep <pattern>           ranked search over title, labels, id and body
 */
import fs from 'fs'
import path from 'path'
import process from 'process'
import os from 'os'

// FIRST, before anything can print: blocking pipe writes so process.exit never drops queued output past 64 KiB, and a
// reader that hangs up (`| head -1`) ends the run with exit 141, no stack trace. Why, measured: lib/pillar/stdio.ts (TRDD-8WYTUN2F).
const { makeStdioPipeSafe } = await import('../lib/pillar/stdio.ts')
makeStdioPipeSafe('trddgrep')
// Every end that is not a success goes through `finish`, which names its class (TRDD-6J0BA0JS).
const ending = await import('../lib/pillar/finish.ts')
/** @type {typeof ending.finish} */
const finish = ending.finish
const { askForErrorClass, classOfError, classOfResult, ERROR_CLASSES } = ending
const { TRDD_ZONES, parseTrddFile, findTrddAcrossRoots, assertDesignDir, STATE_HEADING_SOURCE } = await import('../lib/trdd-store.ts')
const { parseFrontmatterUntyped, withoutFile } = await import('../lib/gray-matter-nocache.ts')
const { normalizeTrddRef, comparePriority, classifyBlockerRef } = await import('../lib/trdd-graph.ts')
const { readyQueueFrom } = await import('../lib/trdd-doctor.ts')
const { walkCards, cardGraph, readyQueueInput } = await import('../lib/pillar/card-graph.ts')
const { findDesignRoot } = await import('../lib/pillar/design-root.ts')
const { palette } = await import('../lib/pillar/cli.ts')
const { groupRefusal } = await import('../lib/pillar/group-folders.ts')
const { runningCopyLines, toolCommand } = await import('../lib/pillar/self-name.ts')
// Messages that tell the reader to RUN a command print this resolved form, never the bare name: PATH may resolve the
// bare name to another product's launcher (TRDD-L75NW63W).
const run = toolCommand('trddgrep')

/**
 * A card as the graph carries it. The labels field is left out: the index path never supplies it (index-open.ts GraphCard).
 * @typedef {Omit<import('../lib/pillar/card-graph.ts').Card, 'labels'>} Card
 */
/** @typedef {{ card: Card, depth: number, cyclic: boolean, crossRoot?: boolean }} RootHit */
// Colour only for a person at a terminal: a pipe, a test spawn or NO_COLOR gets clean bytes. Same rule as the palette in
// src/lib/pillar/cli.ts (prrdgrep/specgrep). TRDD-YTMZIMXM.
/** @type {Record<string, (s: string) => string>} */
const C = palette(Boolean(process.stdout.isTTY) && !process.env.NO_COLOR)

// EXIT CODES — 0 clean · 1 findings · 2 THE CHECK COULD NOT RUN.
// `validate` is the WRITE GATE, and until now a gate that could not read its
// corpus exited 0 — "I found nothing wrong" and "I looked at nothing" were the
// same answer. They are now different answers with different exit codes.
process.on('uncaughtException', (err) => {
  // A BLOCKED edit is a 2 like everything else here — the caller asked for a mutation and
  // none happened. But 2 also means "no corpus", so a retry loop keying on the code alone
  // would spin forever in the wrong directory. `STALE` first is the only thing that can
  // carry that distinction, and it is the same token prrdgrep and specgrep print — all
  // three tools share one retry contract or none of them does. (TRDD-D7KVF4HQ)
  const stale = err?.name === 'StaleDocumentError'
  console.error(`${stale ? 'STALE ' : ''}trddgrep: could not run — ${err?.message ?? err}`)
  if (process.env.TRDD_DEBUG) console.error(err?.stack ?? '')
  finish(2, classOfError(err))
})

// Value flags are STRIPPED before `cmd` and the positionals are read, so a flag may sit anywhere in
// the line without shifting the positional arguments. They go through ONE helper for a
// reason: the first version located `--design-dir` by index in a list that still held
// other flags, and the `--no-index` filter had to run first or it shifted that value by
// one. That ordering hazard is a property of index arithmetic on a shared list, so it
// would return with every flag added. Taking each flag OUT removes it structurally.
const rawArgv = process.argv.slice(2)
// `--version` ALONE answers before any flag parse, walk-up or corpus check (TRDD-E5TV4T47): it is the frozen line the
// janitor checks on an explicit path, so it prints exactly `3-pillars-tasks-management <version>` and exits 0 even with no
// design/ anywhere. Run here, before takeFlag/findDesignRoot/KNOWN_FLAGS, any of which would refuse it or write to stderr.
// issue 61: `--design-dir DIR` (or `--design-dir=DIR`) on either side answers the same line; the corpus is never read here. Any other argument, or a --design-dir with no value, is an unknown option.
const versionArgAt = rawArgv.indexOf('--version')
const beside = rawArgv.filter((_, i) => i !== versionArgAt)
const versionOnly = versionArgAt >= 0 && (beside.length === 0
  || (beside.length === 1 && /^--design-dir=./.test(beside[0]))
  || (beside.length === 2 && versionArgAt !== 1 && beside[0] === '--design-dir' && beside[1].length > 0 && !beside[1].startsWith('--')))
if (versionOnly) {
  const { versionLine } = await import('../lib/pillar/plugin-version.ts')
  console.log(versionLine())
  process.exit(0)
}
const { TRDD_VERBS, TRDD_GLOBAL_VALUED, helpVerb, helpWithoutOptions, verbsWith, listed } = await import('../lib/pillar/verb-options.ts')
// THE USAGE LINE OF EACH MUTATING VERB (one that changes a card, or repairs the index, on purpose), in ONE place (TRDD-YTMZIMXM). Each verb's own parse reads its refusal
// text from here, and `<verb> --help` / `<verb> -h` prints the same line, so the two cannot drift apart. `new`
// has no parseVerbArgs call (it owns its stray-token check), so this is its only usage line; it lists `--column`
// because `new` honours the globally-stripped `--column` as the card's starting column. `fix` and `index-verify`
// are here although they are not STRICT_PARSE_VERBS: both are mutating (`index-verify` with --repair), and `fix -h`
// used to look up a card called "-h" and exit 1 — the `archive -h` failure again (TRDD-YTMZIMXM).
// Both help paths share the repair usage without a nullable map lookup (TRDD-9P8DRVEI).
const FIX_USAGE = `${run} fix <id> [--dry-run]  or  ${run} fix --path <file> [--dry-run]`
const MUTATING_VERB_USAGE = new Map([
  ['edit', `${run} edit <id> --at-line N (--expect X | --expect-blank) --replace Y [--allow-empty-replace] [--no-bump]`],
  ['new', `${run} new --title T --task-type X [--author W] [--assignee W] [--column C] [--allow-skip --reason TEXT] [--min-approval ROLE] [--authority ROLE] [--parent ID [--derived npt|eht]] [--key-phrases P,Q] [--depends-on TRDD-A,PROJECT] [--npt A,B] [--eht A,B] [--body TEXT | --body - | --body-file FILE] [--acceptance CHECKLIST] [--local]`],
  ['move', `${run} move <id> <column> [--approver <identity>] [--reason <text>] [--superseded-by <id>] [--clear-blocker] [--allow-skip] [--no-stage] [--expect-column C]`],
  ['set', `${run} set <id> <field> <value> [--no-bump]  or  ${run} set <id> <field> --unset [--no-bump]  (min-approval-requirement also takes --approver user --reason <text>; mandated-by <lower title> takes --approver <who> --reason <why>)`],
  ['append', `${run} append <id> "## Approval log" "<text>" | - [--create] [--no-bump]`],
  ['check-box', `${run} check-box <id> <1-based box number> [--uncheck] [--no-bump]`],
  ['archive', `${run} archive <TRDD-ID | file path> [--approver <identity>] [--as completed|cancelled|superseded] [--reason <text>] [--superseded-by <id>] [--clear-blocker] [--allow-skip] [--no-stage]`],
  ['fix', FIX_USAGE],
  ['index-verify', `${run} index-verify [--all] [--repair] [--take-over-foreign] [--prune]`],
])
const VERB_USAGE = new Map([
  ...MUTATING_VERB_USAGE,
  ['lint', `${run} lint [<id>] [--strict] [--min-severity warn|error] [--rule CODE[,CODE]] [--limit N] [--porcelain]`],
  ['validate', `${run} validate [--strict] [--min-severity warn|error] [--rule CODE[,CODE]] [--porcelain]`],
  ['doctor', `${run} doctor [--strict] [--min-severity warn|error] [--rule CODE[,CODE]] [--limit N] [--porcelain]`],
  ['show', `${run} show <id> [--porcelain | --json] [--design-body | --no-design-body]`],
  ['next', `${run} next [--porcelain] [--limit N] [--column C]`],
  ['board', `${run} board [--porcelain] [--limit N] [--column C]`],
  ['roots', `${run} roots [--limit N]`],
  ['why', `${run} why <id>`],
  ['unblocks', `${run} unblocks <id>`],
  ['cat', `${run} cat <id>`],
  ['env', `${run} env`],
])
// A request for the usage of a verb is answered HERE, before the line is parsed, the corpus is looked for or anything is
// written: `fix -h` once looked up a card called "-h" and `add silver -h` of prrdgrep wrote a rule.
const helpOf = helpVerb(rawArgv, TRDD_VERBS, TRDD_GLOBAL_VALUED)
if (helpOf !== undefined) {
  console.log(`usage: ${VERB_USAGE.get(helpOf)}`)
  process.exit(0)
}
/**
 * POSIX END OF OPTIONS (`--`, TRDD-5XA4KO31): the first `--` ends option parsing, so every token after it is a
 * POSITIONAL — even one spelled `-x` or `--foo`, a second `--` included — and it is never a flag and never a
 * flag's value. ONE predicate serves every scan below: takeFlag and takeSwitch read only what comes before
 * the marker, the verb parsers drop it and push what follows, and the unknown-option scans stop at it.
 * @param {string[]} list
 * @returns {number}
 */
function optionsEnd(list) {
  const i = list.indexOf("--")
  return i < 0 ? list.length : i
}

/**
 * Strip the first VALUELESS `--name` BEFORE the end marker; a `--name` after it is a positional.
 * @param {string[]} list
 * @param {string} name
 * @returns {[boolean, string[]]}
 */
function takeSwitch(list, name) {
  const i = list.indexOf(name)
  if (i < 0 || i >= optionsEnd(list)) return [false, list]
  return [true, [...list.slice(0, i), ...list.slice(i + 1)]]
}

// A marker IN FRONT of the line is legal POSIX too (`trddgrep -- show <id>`): every token after it is a
// positional, the verb included. Re-anchored behind that verb so ONE rule serves both spellings.
const typed = helpWithoutOptions(rawArgv)
const argLine = typed[0] === "--" ? (typed.length > 1 ? [typed[1], "--", ...typed.slice(2)] : []) : typed

// FIRST of all options, so that a refusal of any other one is classed too.
const errorClassSwitch = takeSwitch(argLine, "--error-class")
askForErrorClass(errorClassSwitch[0])
const noIndexSwitch = takeSwitch(errorClassSwitch[1], "--no-index")
const noIndex = noIndexSwitch[0]
let rest = noIndexSwitch[1]

/**
 * Take `--name <value>` or its POSIX twin `--name=<value>` out of the list before the end marker; returns the
 * value (or undefined) and the rest. The two spellings are ONE branch (TRDD-5XA4KO31), so a flag can never be
 * honoured in one form and silently dropped in the other, and a repeat through either form is "given twice".
 *
 * A MISSING value is a could-not-run, not ''. "Each consumer validates its own value" was the theory;
 * measured, none of them can: `Number('') === 0` and `0` is `--limit`'s documented "no limit", so a
 * truncated `--limit` UNCAPPED the output the cap exists to bound (129 lines vs the 112-line cap), and
 * `path.resolve('')` is the cwd, so a valueless `--design-dir` silently retargets the corpus and then
 * blames the working directory in its diagnostic. `--limit=` is the same truncation, so an EMPTY value takes
 * this path too, never the empty string. The end marker is never consumed as a value.
 * @param {string[]} list
 * @param {string} name
 * @returns {[string | undefined, string[]]}
 */
function takeFlag(list, name) {
  const end = optionsEnd(list)
  const at = []
  for (let i = 0; i < end; i++) if (list[i] === name || list[i].startsWith(`${name}=`)) at.push(i)
  if (at.length === 0) return [undefined, list]
  // A REPEAT is a could-not-run, never a silent last-wins: the two spellings are one flag, so
  // `--limit 5 --limit=6` is the same flag given twice (TRDD-5XA4KO31).
  if (at.length > 1) {
    console.error(`trddgrep: ${name} given twice`)
    finish(2, 'USAGE')
  }
  const i = at[0]
  if (list[i] !== name) {
    const fromEq = list[i].slice(name.length + 1)
    if (fromEq === "") {
      console.error(`trddgrep: ${name} needs a value`)
      finish(2, 'USAGE')
    }
    return [fromEq, [...list.slice(0, i), ...list.slice(i + 1)]]
  }
  const value = list[i + 1]
  if (value === undefined || value === "--") {
    console.error(`trddgrep: ${name} needs a value`)
    finish(2, 'USAGE')
  }
  return [value, [...list.slice(0, i), ...list.slice(i + 2)]]
}

/**
 * THE ONE PARSE of a verb's own arguments: flags (with their values) are taken out by a
 * left-to-right scan, the positionals are what is left IN ORDER, and their COUNT is checked.
 *
 * WHY one shared parse, not fixed argv slots. Every verb that read a positional from a
 * fixed index read a flag AS that positional whenever the flag came first:
 * `append <id> <heading> --create "<line>"` took `--create` as the line (2026-09-24, twice);
 * `fix --dry-run <id>` looked up a card called `--dry-run`; `edit --no-bump <id>` aimed the
 * write at `--no-bump`; `move`/`archive` read `argv[1]`/`argv[2]` and only looked for their
 * flags AFTER them (TRDD-WADR21A3). Each verb fixing its own slots is how the defect came
 * back verb by verb, so every verb goes through this one function and no verb indexes argv.
 *
 * A wrong COUNT is a could-not-run (exit 2), never a silent drop: an extra positional used
 * to be ignored (`fix A B` repaired A and said nothing about B), and a missing one became a
 * lookup of `undefined` that reported "no TRDD" — a not-found verdict (exit 1) for a command
 * that never named a card. A valued flag whose next token is missing or is one of the verb's
 * own flags exits 2 too: consuming `--clear-blocker` as the `--reason` text would drop the
 * switch silently. `strictFlags` refuses any other `--` token; it is off only for the verbs
 * whose free-text positional (a field value, an appended line) may legitimately start `--`.
 * The one value that cannot be passed as a positional is a token spelled exactly like one
 * of the verb's own flags. With `strictFlags` off (`set`, `append`) a misspelled switch such as
 * `--no-bmup` is taken as the value — accepted, because the positional COUNT still catches the
 * other typos: a misspelled switch anywhere but in the value slot is one positional too many.
 * `optionalPositionals` is how many positionals MAY follow the required ones (only `lint [<id>]` uses it, TRDD-A7S8L4AD):
 * the count refusal then triggers on more than required + optional, and the caller reads the optional one from `positionals`.
 * @param {string} verb
 * @param {string[]} tokens
 * @param {{ positionals: string[], optionalPositionals?: number, strictFlags?: boolean }} opts
 * @returns {{ switches: Set<string>, values: Record<string, string>, positionals: string[] }}
 */
function parseVerbArgs(verb, tokens, { positionals, optionalPositionals = 0, strictFlags = true }) {
  // The options and the usage line of a verb come from one place each, so no call of this parse can take an option
  // that the usage of the verb does not name (TRDD-YTMZIMXM).
  const { switches, valued } = /** @type {import('../lib/pillar/verb-options.ts').VerbOptions} */ (TRDD_VERBS.get(verb))
  const usage = VERB_USAGE.get(verb)
  const sw = new Set()
  /** @type {Record<string, string>} */
  const values = {}
  const pos = []
  const own = new Set([...switches, ...valued])
  /** @param {string} msg */
  const fail = (msg) => {
    console.error(`trddgrep: ${msg} — usage: ${usage}`)
    finish(2, 'USAGE')
  }
  // POSIX end of options (TRDD-5XA4KO31): the first marker drops out and every token after it is a
  // POSITIONAL, even one spelled `-x` or `--foo` — a second marker included. The COUNT checks below still run,
  // so `show -- a b` is still a refusal.
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === "--") {
      pos.push(...tokens.slice(i + 1))
      break
    }
    // `--opt=value` is `--opt value` for a VALUED flag (TRDD-5XA4KO31). The canonical name keys `values`, so
    // both spellings are ONE flag: a repeat through either form is still "given twice". Only a valued flag takes
    // the `=` form, so `--strict=1` and `--nope=1` both fall through and are refused naming the WHOLE token.
    const eqAt = t.startsWith("--") ? t.indexOf("=") : -1
    const name = eqAt < 0 ? t : t.slice(0, eqAt)
    if (switches.includes(name) && eqAt < 0) {
      sw.add(name)
    } else if (valued.includes(name)) {
      const inline = eqAt < 0 ? undefined : t.slice(eqAt + 1)
      const v = inline ?? tokens[i + 1]
      // A marker, a missing token and an EMPTY `=` value are a MISSING value; an empty SPACE-form value stays
      // legal (a free-text field may be cleared with one), and `--limit=` can never mean the 0 that uncaps output.
      if (v === undefined || v === '--' || inline === '' || own.has(v)) fail(`${name} needs a value`)
      if (name in values) fail(`${name} given twice on \`${verb}\``)
      values[name] = v
      if (eqAt < 0) i++
    } else if (t.startsWith("--") && (strictFlags || verbsWith(name, TRDD_VERBS).length > 0)) {
      // TRDD-XHYXGIJK: an option of another verb is no value and no text, also where a free text may begin with two hyphens: behind -- it is one.
      const owners = verbsWith(name, TRDD_VERBS)
      fail(`unrecognised option ${t} on \`${verb}\`${owners.length && !owners.includes(verb) ? ` (it belongs to ${listed(owners)})` : ''}`)
    } else {
      pos.push(t)
    }
  }
  if (pos.length < positionals.length) fail(`\`${verb}\` is missing ${positionals.slice(pos.length).join(' ')}`)
  if (pos.length > positionals.length + optionalPositionals) fail(`unrecognised argument(s) on \`${verb}\`: ${pos.slice(positionals.length + optionalPositionals).join(' ')}`)
  return { switches: sw, values, positionals: pos }
}

/**
 * A text that no shell has touched: from a file, or from stdin where `-` stands for it (TRDD-GBWYK8AD). The line breaks at its end fall away, as
 * a shell drops them when it puts the output of a command into an argument; everything else stays as it is.
 * @param {string} source
 */
function textFrom(source) {
  try {
    if (source === '-' && process.stdin.isTTY) throw new Error('nothing is piped into it')
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(source === '-' ? 0 : source)).replace(/\n+$/, '')
    // A command that failed in front of the pipe sends nothing, and an empty text would be written as if it had been meant.
    if (text === '') throw new Error('it is empty')
    return text
  } catch (err) {
    console.error(`trddgrep: could not read the text from ${source === '-' ? 'stdin' : source} - ${/** @type {Error} */ (err).message}`)
    finish(2, 'USAGE')
  }
}
/**
 * @template {string | undefined} T
 * @param {T} text
 */
const textOrStdin = (text) => (text === '-' ? textFrom('-') : text)

// `--path <file>` — name a `fix` target by file path instead of id (TRDD-9JOCY2EJ).
// Stripped here, like `--design-dir`, so it never reaches the unknown-option check below.
let pathVal
;[pathVal, rest] = takeFlag(rest, '--path')

let designDirVal, minSeverityVal, ruleVal
/** @type {string | undefined} */
let columnVal
/** @type {string | undefined} */
let limitVal
;[designDirVal, rest] = takeFlag(rest, '--design-dir')
;[limitVal, rest] = takeFlag(rest, '--limit')
;[columnVal, rest] = takeFlag(rest, '--column')
;[minSeverityVal, rest] = takeFlag(rest, '--min-severity')
;[ruleVal, rest] = takeFlag(rest, '--rule')
// `--key-phrase A[,B]`: the TRDDs that hold one of these phrases, whole (3P-FLD-300). A search of its own, without a verb.
let keyPhraseVal
;[keyPhraseVal, rest] = takeFlag(rest, '--key-phrase')

// `--porcelain` is VALUELESS, so it must not go through `takeFlag` (which would eat the
// next token as its value). Machine-readable mode for `show` and the default search:
// one record per line, TAB-separated, path FIRST (TRDD-IPSNDKGM — the mode library
// consumers parse instead of the ranked human output).
const porcelainSwitch = takeSwitch(rest, '--porcelain')
const porcelain = porcelainSwitch[0]
rest = porcelainSwitch[1]

// `--json` — valueless, stripped like `--porcelain` for the same reason. `show <id> --json` prints the whole card as ONE
// JSON object, a frozen machine contract the janitor consumes (TRDD-E5TV4T47). Every other verb refuses it below, and so
// does `show` combined with `--porcelain` or a body-scope flag: picking one of two output modes silently answers a
// question the caller did not ask.
const jsonSwitch = takeSwitch(rest, '--json')
const json = jsonSwitch[0]
rest = jsonSwitch[1]

// `--design-body` / `--no-design-body` — which HALF of a card's body this run reads.
//
// 3P-TRDD-13: the implementation design lives in the SAME file, after the exact divider
// line below, at most once per card. So a card's prose is two documents in one, and a
// question asked of the whole file cannot tell "the original body says X" from "the
// design says X". These narrow WHAT IS READ; neither flag reproduces the current
// behaviour byte-for-byte (the whole body).
//
// Valueless, so they are stripped here rather than through `takeFlag` (which would eat
// the next token as a value) — the same treatment `--porcelain` gets, and the same
// reason. They are ALSO in KNOWN_FLAGS: stripping means the unknown-option check never
// sees them, and a flag whose acceptance depends on the order two filters run in is the
// index-arithmetic hazard `takeFlag`'s own comment records.
const DESIGN_DIVIDER = '<!-- @trdd:design-body -->'
const designBodySwitch = takeSwitch(rest, '--design-body')
const noDesignBodySwitch = takeSwitch(designBodySwitch[1], '--no-design-body')
const designBodyFlag = designBodySwitch[0]
const noDesignBodyFlag = noDesignBodySwitch[0]
// BOTH is a could-not-run, never a silent pick. They ask opposite questions, so choosing
// one would answer a question the caller did not ask — with an exit code that looks like
// a verdict (the `--min-severity` defect this file already carries the scar of).
if (designBodyFlag && noDesignBodyFlag) {
  console.error('trddgrep: --design-body and --no-design-body are mutually exclusive — pass one')
  finish(2, 'USAGE')
}
const bodyScope = designBodyFlag ? 'design' : noDesignBodyFlag ? 'original' : 'all'
rest = noDesignBodySwitch[1]

/**
 * The half of `body` this run is asking about — or `null` for "this card has none".
 *
 * `null` is the load-bearing return. A card with NO divider has no design body, and the
 * ONE thing it must never do is answer `--design-body` with its whole prose: that is the
 * "unread reads as clean" inversion pointed the other way — a card that carries no design
 * at all would answer every design question with its original body, and confidently.
 *
 * The FIRST divider splits. 3P-TRDD-13 allows at most one; a second is a lint finding, not
 * this reader's to adjudicate, and taking the first keeps the original body correct (it is
 * bounded by the first divider under either interpretation).
 */
/** Does `body` carry a `@trdd:design-body` divider at all? The ONE divider predicate — both
 * `bodySlice` (below) and `show`'s no-flag rendering (#165 follow-up, #167 review) call this
 * instead of each running its own `.find`/`.some` over the same marker.
 * @param {string} body
 * @returns {boolean}
 */
function hasDesignDivider(body) {
  return body.split('\n').some((l) => l.trim() === DESIGN_DIVIDER)
}

/**
 * @param {string} body
 * @returns {string | null}
 */
function bodySlice(body) {
  if (bodyScope === 'all') return body
  const lines = body.split('\n')
  const i = lines.findIndex((l) => l.trim() === DESIGN_DIVIDER)
  if (i < 0) return bodyScope === 'design' ? null : body
  return bodyScope === 'design' ? lines.slice(i + 1).join('\n') : lines.slice(0, i).join('\n')
}

// WHY walk-up (TRDD-7KY62GNB Step 1): run from a subdirectory the tool used to look at
// <cwd>/design only and report a missing corpus; findDesignRoot stops at the git toplevel.
const found = designDirVal ? { rule: 'flag', designDir: '', boundary: null } : findDesignRoot()
const designDir = path.resolve(designDirVal ?? found.designDir)
if (found.rule === 'walk-up') {
  console.error(`trddgrep: corpus ${designDir} (found by walk-up from ${process.cwd()})`)
}
if (found.rule === 'local-walk-up') {
  console.error(`trddgrep: corpus ${designDir} (found by walk-up from ${process.cwd()}, bounded at ${found.boundary})`)
}
const argv = rest
// What the per-LEVEL scans below may examine: everything BEFORE the end marker. A token after it is a positional
// (`show -- --foo` names a card, it does not pass a flag), so it is never refused as an unknown option and never
// read as a switch (TRDD-5XA4KO31).
const argvOptions = argv.slice(0, optionsEnd(argv))
if (keyPhraseVal !== undefined && argv.length > 0) {
  console.error(`trddgrep: --key-phrase is a search of its own; it takes no verb and no other word (got ${argv.join(' ')})`)
  finish(2, 'USAGE')
}
const cmd = keyPhraseVal !== undefined ? '--key-phrase' : (argv[0] ?? 'board')
/** Does the verb of this call have `option`, by the verb table? @param {string} option */
const takes = (option) => verbsWith(option, TRDD_VERBS).includes(cmd)
/** Refuse a `--` word that this call does not take; an option of other verbs names them (TRDD-YTMZIMXM). @param {string} option */
function refuseOption(option) {
  const owners = verbsWith(option, TRDD_VERBS)
  const what = owners.length === 0 || owners.includes(cmd)
    ? `unknown option ${option}`
    : `${option} belongs to ${listed(owners)}, not to ${TRDD_VERBS.has(cmd) ? `\`${cmd}\`` : 'a search'}`
  console.error(`trddgrep: could not run — ${what} — see \`${run} help\``)
  finish(2, 'USAGE')
}
// No `arg = argv[1]`: each verb reads its positionals through parseVerbArgs (TRDD-WADR21A3).

// No write gate: writes target the caller's own project corpus (`<cwd>/design` or
// `--design-dir`); the cwd gate was removed by USER ruling (TRDD-7KY62GNB) because the tools
// are universal.

// THE VERB MUST COME FIRST. `lib/pillar/cli.ts` strips the edit flags from anywhere before
// it binds its verb; here `parseEditFlags` is a lazy import inside the `edit` case, so it
// cannot. Without this refusal `cmd` binds to the FLAG: measured,
// `trddgrep --at-line 4 --expect X --replace Y edit TRDD-XXXXXXXX` ran a regex SEARCH for
// "--at-line", edited nothing, and exited 0 — a governance write that silently did not
// happen while the tool reported success. The byte-identical argument order really does
// edit under prrdgrep/specgrep, which is precisely the cross-tool drift the shared core
// exists to prevent, so this fails loudly rather than diverging quietly.
const EDIT_FLAGS = new Set(['--at-line', '--expect', '--replace', '--allow-empty-replace', '--expect-blank'])
if (EDIT_FLAGS.has(cmd)) {
  console.error(
    `trddgrep: put the verb first — \`${run} edit <id> ${cmd} …\`; the edit flags follow it.`,
  )
  finish(2, 'USAGE')
}

// An UNKNOWN OPTION is a could-not-run (2), never a silently-ignored token.
//
// The shared core enforces this at `lib/pillar/cli.ts:193` — which is why `prrdgrep --xyzzy`
// and `specgrep --xyzzy` both exit 2 with "could not run — unknown option" — and trddgrep,
// which does NOT route through that core, had no equivalent. Measured 2026-08-16:
// `trddgrep validate --min-severity error` printed all 265 findings (264 of them WARN) and
// exited 1, exactly as the bare command does. `--min-severity` does not exist. It was not
// rejected, not warned about, not even mentioned: the flag was dropped on the floor and the
// tool answered a DIFFERENT question than the one asked, with an exit code that looks like a
// verdict. A caller filtering for errors gets the unfiltered corpus and no way to tell.
//
// That is the same defect class this repo has been finding all day in other tools (a CLI
// printing `error: unknown option` and exiting 0, so its caller reported success having run
// nothing) — and finding it in our own governance gate is worse, because `validate` is the
// tool other tools trust. Two sibling CLIs behaving one way and the third behaving another is
// also precisely the cross-tool drift the shared core exists to prevent.
//
// `edit` is exempt HERE because it owns a stricter check of its own further down (it rejects
// stray tokens rather than allowlisting, since a mutating verb must never ignore anything).
const KNOWN_FLAGS = new Set([
  '--strict',      // validate | lint | doctor
  '--all',         // index-verify
  '--repair',      // index-verify
  '--take-over-foreign', // index-verify (only with --repair)
  '--prune',       // index-verify
  '--dry-run',     // fix
  '--design-body',    // show | search — stripped above; listed so acceptance is not
  '--no-design-body', // a function of which filter ran first
  '--help',        // `trddgrep --help` itself (this scan includes argv[0]); behind a verb it was answered with the usage of that verb before any parse (TRDD-YTMZIMXM)
  '-h',            // INERT: this scan tests only `--` tokens, so -h never reaches it; listed for symmetry only (TRDD-YTMZIMXM)
])
// `new` and `move` join `edit` in the exemption for the same stated reason: a MUTATING
// verb must never IGNORE a token, and an allowlist can only ever ignore. Each rejects
// every token it did not consume, which is strictly stronger than this check.
const STRICT_PARSE_VERBS = new Set(['edit', 'new', 'move', 'set', 'append', 'check-box', 'archive'])
// Read verbs that build the index cache as a side effect are no mutating verbs. STRICT_PARSE_VERBS and the mutating usage map above
// overlap but differ: a new mutating verb goes in that map, and in STRICT_PARSE_VERBS too when it must reject every token it does not consume.
// What each verb takes, read from its usage line, so that a new option needs no second list (TRDD-GSRPMTMG).
const { correctFrom, valueOf } = await import('../lib/pillar/correction.ts')
const READ_OPTIONS = ['--design-dir', '--limit', '--column', '--min-severity', '--rule', '--key-phrase', '--porcelain', '--json', '--no-index', '--error-class', '--version', ...KNOWN_FLAGS]
/** What a search takes: every word that is no verb, and --key-phrase. */
const SEARCH_OPTIONS = ['--porcelain', '--limit', '--column', '--design-body', '--no-design-body', '--key-phrase']
// What this verb takes, so that a try: line never offers an option that it refuses (TRDD-S9OG7ZNH).
const verbOptions = TRDD_VERBS.get(cmd)
const OWN_OPTIONS = MUTATING_VERB_USAGE.get(cmd)?.match(/--[a-z-]+/g) ?? (verbOptions ? [...verbOptions.switches, ...verbOptions.valued, ...verbOptions.global] : SEARCH_OPTIONS)
const OPTIONS = ['help', '--help', '-h'].includes(cmd) ? READ_OPTIONS : ['--design-dir', '--no-index', '--error-class', '--version', '--help', ...OWN_OPTIONS]
correctFrom('trddgrep', OPTIONS)
if (!STRICT_PARSE_VERBS.has(cmd)) {
  const unknownFlag = argvOptions.find((t) => t.startsWith('--') && !KNOWN_FLAGS.has(t))
  if (unknownFlag) refuseOption(unknownFlag)
  // TRDD-XHYXGIJK: an option of the list above that this verb does not have was dropped: `board --strict` printed the board.
  const own = TRDD_VERBS.get(cmd)
  const unused = own && argvOptions.find((t) => t.startsWith('--') && !own.switches.includes(t) && !own.valued.includes(t))
  if (unused) refuseOption(unused)
}

// EVERY OPTION that is taken off the line before the verb is known is judged HERE, by the verb table (TRDD-XHYXGIJK). An option that the verb
// does not use was dropped, and the call answered another question than the one asked, with an exit code that reads as a verdict. A
// write verb is refused before anything is written. --design-dir, --no-index and --error-class belong to every call. help, --help and -h
// are no verbs of the table, and a call of help has lost these options before it gets here (helpWithoutOptions), so a request for usage is
// never refused over an option (TRDD-YTMZIMXM).
/** @type {[string, boolean][]} */
const GIVEN = [
  ['--path', pathVal !== undefined], ['--design-body', designBodyFlag], ['--no-design-body', noDesignBodyFlag],
  ['--min-severity', minSeverityVal !== undefined], ['--rule', ruleVal !== undefined], ['--column', columnVal !== undefined],
  ['--json', json], ['--porcelain', porcelain], ['--limit', limitVal !== undefined], ['--key-phrase', keyPhraseVal !== undefined],
]
/** The refusal of an option that the verb of this call does not have: the words that fit the option, and the verbs that have it. @param {string} option */
function unusedOption(option) {
  const owners = [...verbsWith(option, TRDD_VERBS), ...(SEARCH_OPTIONS.includes(option) ? ['a search'] : [])]
  if (option === '--path') return `--path applies only to fix, not to ${TRDD_VERBS.has(cmd) ? cmd : 'a search'}`
  if (option.endsWith('design-body')) return `${option} narrows which prose \`show\` and the ranked search read; it has no meaning on \`${cmd}\``
  if (option === '--column') return `--column narrows the board, \`next\` and a search, and names the first column of \`new\`; it has no meaning on \`${cmd}\``
  if (option === '--json') return `--json is the \`show <id> --json\` output; it has no meaning on \`${cmd}\``
  // why, unblocks and roots print prose, which a program that asked for rows would read as rows (TRDD-YTMZIMXM).
  if (option === '--porcelain' && ['why', 'unblocks', 'roots'].includes(cmd)) return `--porcelain has no meaning on \`${cmd}\`, which prints prose; it belongs to ${listed(owners)}`
  return `${option} belongs to ${listed(owners)}, not to ${TRDD_VERBS.has(cmd) ? `\`${cmd}\`` : 'a search'}`
}
if (!['help', '--help', '-h'].includes(cmd)) {
  // --key-phrase looks at one field of the header and reads no text, so nothing narrows which text it reads.
  const unused = GIVEN.find(([option, given]) => given && (!(TRDD_VERBS.has(cmd) ? takes(option) : SEARCH_OPTIONS.includes(option)) || (keyPhraseVal !== undefined && option.endsWith('design-body'))))
  if (unused) {
    console.error(`trddgrep: ${unusedOption(unused[0])}`)
    finish(2, 'USAGE')
  }
}
/** @param {{ column: string }} c */
const inColumn = (c) => columnVal === undefined || c.column === columnVal
/**
 * A column that is on no board and on none of these TRDDs is a slip of the keyboard, and "no cards" would be an answer to it.
 * @param {readonly { column: string }[]} held
 */
async function refuseUnknownColumn(held) {
  const { VALID_COLUMNS } = await import('../lib/trdd-vocabulary.ts')
  if (columnVal === undefined || VALID_COLUMNS.includes(columnVal) || held.some(inColumn)) return
  correctFrom('trddgrep', OPTIONS, [valueOf('--column', columnVal, VALID_COLUMNS)])
  console.error(`trddgrep: ${JSON.stringify(columnVal)} is no column - one of: ${VALID_COLUMNS.join(' ')}`)
  finish(2, 'USAGE')
}

// `show <id> --json` asks for one output, so it is refused beside `--porcelain` or a body-scope flag, which ask for another (TRDD-E5TV4T47).
if (json && (porcelain || bodyScope !== 'all')) {
  console.error('trddgrep: show --json prints the whole card as one object — it cannot be combined with --porcelain, --design-body or --no-design-body')
  finish(2, 'USAGE')
}

// THE VERBS THAT TAKE NO POSITIONAL go through the same parse (TRDD-WADR21A3). Each used to read only
// the flags it knew and ignore every other token: measured at 0fff3dc, `lint extra`, `index-verify extra`
// and `next extra` exited 0 with `extra` dropped — a question the caller asked and the tool never
// answered, reported as success. An extra token is now a could-not-run (2), and so is a `--` token the
// verb does not own (`next --dry-run` used to pass because `--dry-run` is a KNOWN_FLAG for `fix`). The one
// exception is `lint`, which takes ONE optional card id (TRDD-A7S8L4AD, #30): `lint extra` is now a lookup of the
// id `extra`, and an id that names no card is a could-not-run (2) from the `lint` case; a SECOND token is still
// refused here. The
// global flags (`--limit`, `--rule`, `--min-severity`, `--design-dir`, `--porcelain`, the body scope)
// are stripped from argv above, so they never reach this parse. `board` and the `<pattern>` search
// are deliberately NOT listed: bare tokens are how a multi-word search is typed, so neither refuses one.
// A Set, never an object probed with `in`: `trddgrep toString` must stay a search (TRDD-HDJBEYKP).
const NO_POSITIONAL_VERBS = new Set(['lint', 'validate', 'doctor', 'index-verify', 'next', 'roots', 'env'])
// `lint` alone takes ONE optional card id (TRDD-A7S8L4AD, Emasoft/3-pillars-tasks-management#30): the id is read here and
// the `lint` case narrows the corpus lint to that card. `validate` and `doctor` keep refusing every positional.
/** @type {string | undefined} */
let lintId
if (NO_POSITIONAL_VERBS.has(cmd)) {
  const parsed = parseVerbArgs(cmd, argv.slice(1), { positionals: [], optionalPositionals: cmd === 'lint' ? 1 : 0 })
  lintId = parsed.positionals[0]
}
// Rows a list-shaped answer prints before it STOPS AND SAYS SO.
//
// A silent cap is the same class of bug as a silent empty result, and at 10⁵ these
// answers were not merely long: `board` printed 100 000 lines and `roots` 7 782, which
// is output no reader can use and no pager makes meaningful — rendering it was also a
// measurable slice of the query's own cost (TRDD-C069SK9E). `0` means unlimited, and it
// is what reproduces the pre-cap output byte-for-byte, so the bound is a DEFAULT rather
// than a capability removed. The default SEARCH takes the same `--limit` (default 25 there, not 20; `0` = all),
// and it has always said what it dropped, which is the convention these follow.
const DEFAULT_LIMIT = 20
const limit = limitVal === undefined ? DEFAULT_LIMIT : Number(limitVal)
if (!Number.isInteger(limit) || limit < 0) {
  console.error(
    `trddgrep: --limit takes a non-negative integer (0 = no limit), not ${JSON.stringify(limitVal)}`,
  )
  finish(2, 'USAGE')
}
/**
 * @template T
 * @param {T[]} list
 * @returns {T[]}
 */
const capped = (list) => (limit === 0 ? list : list.slice(0, limit))
/**
 * The line a truncation OWES its reader: what was dropped, and how to see it.
 * @template T
 * @param {T[]} list
 * @param {string} hint
 * @returns {string | null}
 */
const droppedNote = (list, hint) =>
  limit > 0 && list.length > limit
    ? `  ${C.y(`… +${list.length - limit} more not shown`)} ${C.d(hint)}`
    : null

// `--min-severity` / `--rule` — real filters for `validate`/`lint`/`doctor`, replacing the
// flag that used to be typed and silently dropped (see the KNOWN_FLAGS comment above).
//
// FILTER AT THE PRINT SITE, not in `lib/trdd-doctor.ts::lintCorpus` — that function is the
// one producer for both this CLI and the vitest suite's own non-vacuity assertions
// (`scanned > 100`), and neither of those callers wants a pre-filtered result. Narrowing
// what is SHOWN is this tool's job; narrowing what is FOUND would be a second, silent
// question asked of the corpus.
//
// `--rule` is comma-separated rather than repeatable: `takeFlag` takes exactly one
// occurrence of a name out of argv (see its own comment above on why flags are stripped
// structurally), so a repeated `--rule` would silently keep only the LAST one — worse than
// not supporting repetition at all. A comma list needs no second mechanism.
//
// VALIDATE AGAINST THE REGISTRY, never against a copy and never with `in` (TRDD-HDJBEYKP).
// The old check was `minSeverityVal in SEVERITY_RANK`, and `in` walks the prototype chain:
// `--min-severity toString` (or `constructor`, `__proto__`) passed, its "rank" was a function,
// every `>=` came out false, and `lint` printed "no findings match the filter" and exited 0 on
// a corpus carrying an error. `--rule NO-SUCH-RULE` did the same by matching nothing. A typo
// must be a could-not-run (2), never a clean verdict. So: `Object.hasOwn` on a rank map built
// from `SEVERITIES`, and every `--rule` entry checked against `LINT_RULE_CODES` — both exported
// by lib/trdd-doctor.ts, the module whose `lintCorpus` emits the findings (its `add()` refuses
// an unregistered code, so the set cannot drift from what lint emits). Matching is exact and
// case-sensitive (`ERROR`, `title-colon` are refused with the valid spellings listed), and an
// EMPTY entry (`--rule ""`, `A,,B`, `A,`) is refused rather than dropped: a dropped entry is
// a code the caller meant to type and did not, silently narrowing the question.
/** @type {Set<string> | null} */
let ruleFilter = null
/** @type {(findings: import('../lib/trdd-doctor.ts').Finding[]) => import('../lib/trdd-doctor.ts').Finding[]} */
let filterFindings = (findings) => findings
if (minSeverityVal !== undefined || ruleVal !== undefined) {
  const { SEVERITIES, LINT_RULE_CODES } = await import('../lib/trdd-doctor.ts')
  const severityRank = Object.fromEntries(SEVERITIES.map((s, i) => [s, i]))
  if (minSeverityVal !== undefined && !Object.hasOwn(severityRank, minSeverityVal)) {
    correctFrom('trddgrep', OPTIONS, [valueOf('--min-severity', minSeverityVal, SEVERITIES)])
    console.error(`trddgrep: --min-severity takes ${SEVERITIES.join('|')}, not ${JSON.stringify(minSeverityVal)}`)
    finish(2, 'USAGE')
  }
  const minSeverityRank = minSeverityVal === undefined ? 0 : severityRank[minSeverityVal]
  if (ruleVal !== undefined) {
    const entries = ruleVal.split(',').map((s) => s.trim())
    if (entries.some((s) => s === '')) {
      console.error(`trddgrep: --rule takes a comma list of rule codes with no empty entry, not ${JSON.stringify(ruleVal)}`)
      finish(2, 'USAGE')
    }
    const unknown = entries.filter((s) => !LINT_RULE_CODES.has(s))
    if (unknown.length > 0) {
      if (unknown.length === 1) correctFrom('trddgrep', OPTIONS, [valueOf('--rule', ruleVal, [...LINT_RULE_CODES], unknown[0])])
      console.error(
        `trddgrep: --rule: unknown rule code(s) ${unknown.join(', ')} — valid codes (LINT_RULE_CODES in lib/trdd-doctor.ts): ` +
          [...LINT_RULE_CODES].sort().join(', '),
      )
      finish(2, 'USAGE')
    }
    ruleFilter = new Set(entries)
  }
  /** Findings this run is willing to SHOW — the corpus itself is never narrowed. */
  filterFindings = (findings) =>
    findings.filter((f) => severityRank[f.severity] >= minSeverityRank && (!ruleFilter || ruleFilter.has(f.rule)))
}

// Issue 159: help/--help/-h must work with no design/ corpus present. Probe the corpus
// ourselves before the unconditional gate below; on failure print a short banner and exit 0
// instead of erroring. When a corpus genuinely exists this is a no-op and the real
// switch-case 'help' block further down still renders the full banner as before.
if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
  try {
    assertDesignDir(designDir)
  } catch {
    console.log(`${run} - query, CREATE, MOVE AND validate the TRDD corpus (offline; no server)`)
    console.log('Run this from inside a project with a design/ corpus for the full command reference,')
    console.log('or pass --design-dir <path>.')
    process.exit(0)
  }
}

// `env` is EXEMPT, and this is the one exemption that matters: it is the verb whose whole
// job is to explain what this tool concluded about where it is running, so gating it on a
// corpus existing means the diagnostic is unavailable in precisely the situation that
// prompts a human to ask for it ("trddgrep says nothing in this project — why?"). Every
// other verb READS the corpus and must still refuse loudly when it is absent.
// WHY the extra line: a failed walk-up falls back to <cwd>/design, so the error alone would
// not tell the user how far the search went.
if (cmd !== 'env' && found.rule === 'not-found' && !fs.existsSync(designDir)) {
  console.error(`trddgrep: no design/ found from ${process.cwd()} up to git toplevel ${found.boundary}`)
}
if (cmd !== 'env' && found.rule === 'local-scope') {
  console.error(`trddgrep: start ${process.cwd()} is under .claude/local (LOCAL scope); no walk-up to the project design/`)
}
// WHY refuse writes (TRDD-18X03E6N): a realpath-only LOCAL start (boundary null) resolves no real
// corpus; a write must never land at <symlink>/design or anywhere else from there.
if (found.rule === 'local-scope' && found.boundary === null && (STRICT_PARSE_VERBS.has(cmd) || cmd === 'fix' || (cmd === 'index-verify' && argvOptions.includes('--repair')))) {
  finish(2, 'NOT-FOUND')
}
// TRDD-66992HZS: reject omitted line numbers before corpus validation, registration, or target lookup.
// A TRDD spans a document; unlike a rule or clause, it has no line to default to.
/** @type {ReturnType<typeof import("../lib/pillar/cli.ts").parseEditFlags>} */
let parsedTrddEdit = { edits: [], rest: [] }
if (cmd === "edit") {
  const { parseEditFlags, UsageError } = await import("../lib/pillar/cli.ts")
  parsedTrddEdit = parseEditFlags(argv.slice(1))
  const missing = parsedTrddEdit.edits.findIndex((edit) => edit.line === undefined)
  if (missing >= 0) {
    throw new UsageError(`edit #${missing + 1} needs --at-line (a TRDD record spans the whole document)`)
  }
}

const ofGroup = groupRefusal(designDir)
if (ofGroup !== null && cmd !== 'env') {
  console.error(`trddgrep: ${ofGroup}`)
  finish(2, 'RULE')
}
if (cmd !== 'env') assertDesignDir(designDir)

// Host corpus registry (TRDD-3Z8RW9PB, supervisor rulings over DD12). The first non-env invocation that sees a corpus
// appends it (corpus test + temp-root skip inside observeCorpus); ONLY index-verify marks or clears `missing`, and
// prints the one warning at the transition. env and every other verb write nothing else to the registry.
// The registry is a cache, so a failure here is ONE warning and the verb still runs.

if (!['help', '--help', '-h', 'env'].includes(cmd) && fs.existsSync(designDir)) {
  try {
    const { observeCorpus } = await import('../lib/pillar/registry.ts')
    for (const w of await observeCorpus(designDir, cmd === 'index-verify' ? 'verify' : 'first-sight')) console.error(`trddgrep: ${w}`)
  } catch (err) {
    console.error(`trddgrep: corpus registry not updated — ${/** @type {Error} */ (err)?.message ?? err}`)
  }
}

// ---- the corpus walk, through the ONE owner (walkCards, lib/pillar/card-graph.ts) ----
// The files that vanished mid-scan, pushed by the walk and reported once after it (reportVanished).
/** @type {string[]} */
const vanished = []

/** The mid-scan casualties, reported once — after the walk that found them. */
function reportVanished() {
  if (!vanished.length) return
  console.error(`trddgrep: ${vanished.length} file(s) vanished mid-scan and were skipped:`)
  for (const f of vanished.slice(0, 5)) console.error(`  · ${path.relative(process.cwd(), f)}`)
  if (vanished.length > 5) console.error(`  … and ${vanished.length - 5} more`)
}

/**
 * TRDD-7UVVT1Q8 S12 — the cards a read verb left OUT of its answer because their frontmatter does not parse, by id.
 *
 * Such a card has no column, title or edges to print (the store reads it as field-less and says why in parseError), so
 * a row of it is a lie: before S12 the board filed it under NO COLUMN, --porcelain printed it as column "(none)" with
 * an empty title, and every verb exited 0 with nothing on stderr — a consumer could not tell a broken card from a card
 * that has no column. Now its row is OMITTED, every other row prints as before, each omitted card gets ONE stderr line
 * (file + parse error), and the verb exits 3: a PARTIAL answer, the code prrdgrep and specgrep use for a refused file.
 */
const omitted = new Map()
/** @param {Card} c */
const omit = (c) => {
  omitted.set(c.id, c)
}
/**
 * A row filter: true for a readable card; an unparseable one is recorded as omitted and filtered out.
 * @param {Card} c
 */
const keep = (c) => {
  if (!c.parseError) return true
  omit(c)
  return false
}
// ONE line per card: a YAML error carries a multi-line source snippet, and a control or format character (ESC, BEL,
// U+202E) in it or in the path would be interpreted by the terminal instead of printed — the same strip the fence
// refusal applies (lib/gray-matter-nocache.ts).
const UNPRINTABLE = /[\p{Cc}\p{Cf}]/gu
/** @param {unknown} s */
const oneLine = (s) => String(s).replace(/\s*\n\s*/g, ' ').replace(UNPRINTABLE, '').trim()
/**
 * @param {Card} c
 * @param {unknown} msg
 */
const unparsedLine = (c, msg) =>
  `trddgrep: ${c.id} omitted — frontmatter does not parse: ${oneLine(path.resolve(c.filePath))} — ${oneLine(withoutFile(String(msg), c.filePath))}`
/** Name every omitted card on stderr, then exit 3. Called once, after the verb printed every readable row. */
function exitPartial() {
  for (const c of omitted.values()) console.error(unparsedLine(c, c.parseError))
  finish(3, 'PARTIAL')
}
/**
 * The one-card form: `show`/`why`/`unblocks` of an unparseable card print nothing on stdout and exit 3.
 * @param {Card} c
 * @param {unknown} msg
 */
function exitUnparsed(c, msg) {
  console.error(unparsedLine(c, msg))
  finish(3, 'PARTIAL')
}

// `fix` is intercepted HERE, before the switch (TRDD-9JOCY2EJ, issue 160): a target is
// now required, and the whole-corpus batch caller keeps calling `fixCorpus` with no
// selector, untouched. `cmd` is a const (:177) and the switch below dispatches on that same
// const at top level, so this intercept — whose every branch exits — made the switch's old
// `case 'fix'` unreachable. That dead case is now DELETED; proven first by placing a throw as
// its first statement and finding it never fired across 42 trddgrep tests and both CLI paths.
if (cmd === 'fix') {
  // A target is required: an id, or `--path <file>` (stripped globally above) — never both,
  // so an id beside `--path` is an extra positional, refused rather than silently ignored.
  const fx = parseVerbArgs('fix', argv.slice(1), { positionals: pathVal ? [] : ['<id>'] })
  const [fixId] = fx.positionals
  const { fixCorpus, lintCorpus, loadCorpus } = await import('../lib/trdd-doctor.ts')
  const dryRun = fx.switches.has('--dry-run')
  const { cards: allCards } = loadCorpus(designDir)
  let target
  if (pathVal) {
    // WHY realpath both sides (TRDD-4A7C2Z8B): path.resolve compares spellings, so on macOS (/tmp -> /private/tmp)
    // or through any symlink the same card was "no TRDD at path". A path that does not exist still exits 1, as before.
    let resolved
    try {
      resolved = fs.realpathSync.native(path.resolve(pathVal))
    } catch (err) {
      // Only a missing path is "no TRDD"; any other failure (EACCES, ELOOP) is a real error and propagates.
      if (/** @type {NodeJS.ErrnoException} */ (err)?.code !== 'ENOENT' && /** @type {NodeJS.ErrnoException} */ (err)?.code !== 'ENOTDIR') throw err
      console.log(C.r(`\nno TRDD at path '${pathVal}'\n`))
      finish(1, 'NOT-FOUND')
    }
    target = allCards.find((c) => fs.realpathSync.native(c.filePath) === resolved)
    if (!target) {
      console.log(C.r(`\nno TRDD at path '${pathVal}'\n`))
      finish(1, 'NOT-FOUND')
    }
  } else {
    const wantId = normalizeTrddRef(fixId)
    target = allCards.find((c) => c.id === wantId)
    if (!target) {
      console.log(C.r(`\nno TRDD with id '${fixId}' in either root\n`))
      finish(1, 'NOT-FOUND')
    }
  }
  // Parse-error guard (see unparsedCardRefusal): fix repairs by RE-READING the header, and a header that does not parse
  // reads as empty, so before this it printed "nothing for `fix` to repair" on a card lint calls broken (it never wrote,
  // but said nothing was wrong). Same refusal as every write verb: exit 2, same prefix, the edit hint, nothing written.
  const { unparsedCardRefusal, duplicateIdRefusal, withDependencyLock, withTrddLock } = await import('../lib/trdd-store.ts')
  // TRDD-G2RJZ9T5: two files with one id would both be picked by the selector below.
  const twice = duplicateIdRefusal(designDir, target.id, 'fix')
  if (twice) {
    console.error(`trddgrep: ${twice}`)
    finish(2, 'RULE')
  }
  const unparsedFix = unparsedCardRefusal(target, 'fix')
  if (unparsedFix) {
    console.error(`trddgrep: ${unparsedFix}`)
    finish(2, 'RULE')
  }
  const before = lintCorpus(designDir).findings.filter((f) => f.id === target.id)
  // WHY THE LOCK (TRDD-YTMZIMXM box 18): fix reads the corpus, then writes the card. A move of this card between those two
  // steps would make fix write it back at the old path, so both run under the card's identity lock, the one the store verbs
  // take (withTrddLock with the same trddLockKey). A writer that takes no lock is not covered.
  // The header guard (TRDD-BIARK6KN) can refuse the repair of this one card: say so and exit non-zero, never "nothing to repair".
  let fixRefused = null
  const repair = () => fixCorpus(designDir, { dryRun, selector: (c) => c.id === target.id, onRefused: (_id, why) => { fixRefused = why } })
  const results = await withDependencyLock(designDir, () => withTrddLock(designDir, target.id, repair))
  if (fixRefused) {
    console.error(`trddgrep: could not run — fix refused, nothing written: ${target.id}, ${fixRefused}`)
    finish(2, 'RULE')
  }
  if (results.length === 0) {
    console.log(C.g(`nothing for \`fix\` to repair on ${target.id} — run \`${run} validate\``))
    process.exit(0)
  }
  console.log(C.b(`\n${dryRun ? 'WOULD REPAIR' : 'REPAIRED'} ${results.length} file(s):\n`))
  for (const r of results) {
    const badge = r.bumped ? C.y('  [updated: bumped]') : C.d('  [mechanical]')
    console.log(`  ${C.b(r.id)}  ${C.d(path.relative(process.cwd(), r.filePath))}${badge}`)
    for (const c of r.changes) console.log(`      • ${c}`)
  }
  // WHY (TRDD-GT8N5C6I): a dry run writes nothing, so lint cannot see the repaired card and any "after" count would be
  // a guess. It used to print `after = before`, which claimed a finding the real run clears (a rename left "after: 1").
  // So a dry run states only the current count; the real run prints the measured before → after.
  if (dryRun) {
    console.log(C.d(`\nlint(${target.id}) now: ${before.length} — the count after the repair is known only after a real run`))
    console.log(C.d('\n(dry run — nothing written)'))
  } else {
    const after = lintCorpus(designDir).findings.filter((f) => f.id === target.id)
    console.log(C.d(`\nlint(${target.id}) before: ${before.length} → after: ${after.length}`))
    console.log(C.y('\nReview and commit.'))
  }
  process.exit(0)
}

/** @type {Card[]} */
const cards = []
const byId = new Map()

/**
 * Whether the missing-index warning should be printed (TRDD-UCPMCQ7J, #38).
 *
 * A missing NATIVE dependency is not an index fault, and the fallback repeats on EVERY verb of a session, so an agent
 * driving the tool through several calls was told the same thing each time and could not tell it from a NEW failure.
 * The first call of a session warns; later calls of the SAME session stay quiet but still print the fallback line. A
 * fresh session (a new CLAUDE_SESSION_ID) warns again, and a call with NO session identity is NEVER suppressed:
 * silence there would hide the outage entirely. The stamp sits with the other per-user state under
 * <home>/.claude/3-pillars/ (the registryPath folder). Every filesystem step is best effort: a cache that cannot be
 * read or written must never change what the tool prints.
 * @param {unknown} err
 * @returns {boolean}
 */
function warnMissingSqliteOnce(err) {
  const e = /** @type {{code?: string}} */ (err)
  if (e?.code !== 'sqlite-unavailable') return true
  const session = process.env.CLAUDE_SESSION_ID || process.env.CLAUDE_CODE_SESSION_ID
  if (!session) return true
  const dir = path.join(os.homedir(), '.claude', '3-pillars', 'sqlite-warning')
  const stamp = path.join(dir, session.replace(/[^A-Za-z0-9_.-]/g, '_'))
  try {
    if (fs.existsSync(stamp)) return false
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(stamp, '')
    return true
  } catch {
    return true
  }
}

/**
 * The index path — tried FIRST, and never silently.
 *
 * `node:sqlite` is a built-in module that needs a recent Node 22, while this CLI
 * otherwise needs nothing but tsx. So the import is LAZY and guarded: on the wrong
 * Node, on a missing build, or on an index fault the tool must still work, because a
 * query tool that dies because its cache is broken is worse than one that has no
 * cache. `--no-index` skips the attempt outright.
 *
 * The failure is LOUD. At 10^5 documents the walk is the outage the index exists to
 * prevent, so falling back to it silently would turn a broken cache into a mysterious
 * multi-minute hang — the operator has to be told which path answered them.
 */
async function tryIndex() {
  if (noIndex) return null
  try {
    const { loadTrddGraphViaIndex } = await import('../lib/pillar/index-open.ts')
    // The build decision (corpus test, ignore check, LOCAL build rule, DD2) comes first; 'none' answers from the walk.
    const { resolveIndex } = await import('../lib/pillar/index-decision.ts')
    const decision = resolveIndex(designDir, 'build')
    if (decision.warning) console.error(`trddgrep: ${decision.warning}`)
    if (decision.kind === 'none') return null
    return loadTrddGraphViaIndex(decision.file, designDir)
  } catch (err) {
    if (warnMissingSqliteOnce(err)) console.error(`trddgrep: the index could not answer — ${/** @type {Error} */ (err)?.message ?? err}`)
    console.error('trddgrep: falling back to the corpus walk (--no-index skips this attempt)')
    return null
  }
}

/**
 * Fill the graph — every card, no prose.
 *
 * The walk loop is load-bearing and must NOT be written as `[...walkCards()]`:
 * spreading the generator materializes every [card, body] pair at once, which is
 * exactly the array TRDD-O4JK6RV3 deleted. Destructuring one pair per iteration is
 * what lets each body die with the iteration that produced it.
 */
async function loadGraph() {
  const indexed = await tryIndex()
  if (indexed) {
    cards.push(...indexed)
    // S12: the index row of an unparseable card carries no error (it is indexed with col '' on purpose, see
    // lib/pillar/index-build.ts), so the ONLY cards that can be one — those whose column came back empty — are
    // re-parsed here, one file each. The walk path carries parseError straight from the store, so both feeders hand
    // the switch the same cards, marked the same way.
    for (const c of cards) {
      if (c.column !== '(none)') continue
      const t = parseTrddFile(c.filePath, /** @type {import('../lib/pillar/kinds.ts').TrddZone} */ (c.zone))
      if (t?.parseError) c.parseError = t.parseError
    }
    // TRDD-G16IRDB1: `next` drops an `approval` card whose min-approval-requirement is `user`, and the index does not
    // carry that field (a column would need a migration for one verb). Approval cards are few, so each is read from its
    // file here, exactly as the unparseable ones above; the walk path gets the same value from cardFieldsFrom.
    for (const c of cards) {
      if (c.column !== 'approval' || c.zone === 'archived') continue
      const t = parseTrddFile(c.filePath, /** @type {import('../lib/pillar/kinds.ts').TrddZone} */ (c.zone))
      c.minApproval = String(t?.frontmatter?.['min-approval-requirement'] ?? '').trim() || null
    }
    for (const c of cards) byId.set(c.id, c)
    return
  }
  for (const [c] of walkCards(designDir, vanished)) cards.push(c)
  for (const c of cards) byId.set(c.id, c)
  reportVanished()
}
// The blocker graph over the cards above (lib/pillar/card-graph.ts): the PROJECT-sibling lookup, the open blockers.
const { outside, cardOf, done, blockers, openBlockers } = cardGraph(designDir, byId)
/**
 * The hint every cross-root holdup prints: its own chain lives in its own root.
 * @param {Card} c
 */
const crossLine = (c) => `PROJECT card ${c.id}, column ${c.column}; its own chain: ${run} --design-dir ${c.crossRoot} why ${c.id}`

/**
 * THE ONE `--porcelain` row (TRDD-IPSNDKGM, frozen for the janitor by TRDD-E5TV4T47): `path<TAB>id<TAB>column<TAB>zone<TAB>title`.
 * Path ABSOLUTE (a consumer cwd is anywhere), title LAST so a rogue tab in it cannot shift the machine fields. The
 * field order is the contract (additive-only); `show`, the search and the bare board all print through this one line.
 * @param {Card} c
 */
const porcelainRow = (c) => [path.resolve(c.filePath), c.id, c.column, c.zone, c.title].join('\t')

/**
 * The STATE block of a body, by the same anchored heading the `append` STATE alias uses, or null. See `show`.
 * @param {string} body
 */
const stateMatch = (body) => body.match(new RegExp(`${STATE_HEADING_SOURCE}[^\\n]*\\n([\\s\\S]*?)(?=\\n## |(?![\\s\\S]))`, 'im'))

/** @param {Card} c */
const fmt = (c) =>
  `${C.b(c.id)} ${C.d(`P${c.priority ?? '?'}`)} ${String(c.column).padEnd(13)} ${String(c.title).slice(0, 62)}${c.crossRoot ? '  [PROJECT]' : ''}`

/**
 * One line each, on stderr, for what the names of the files keep from a list: files no command reads (TRDD-73XF7B5U) and ids that two files
 * carry (TRDD-G2RJZ9T5).
 */
const sayNameFaults = async () => {
  const { misnamedTrddFiles, duplicatedIds } = await import('../lib/trdd-store.ts')
  const odd = misnamedTrddFiles(designDir).length
  if (odd) console.error(`trddgrep: ${odd} file(s) named TRDD-*.md are not read, because the name is not that of a card: see \`${run} lint\``)
  const twice = duplicatedIds(designDir).length
  if (twice) console.error(`trddgrep: ${twice} id(s) have two files or more, of which one is shown: see \`${run} lint\``)
}

/** @param {string | undefined} id */
const need = (id) => {
  const c = byId.get(normalizeTrddRef(id ?? ''))
  // S12: the card EXISTS, so "no TRDD with id" (exit 1) would be false; its row cannot be read, so it is omitted.
  if (c?.parseError) exitUnparsed(c, c.parseError)
  if (!c) {
    console.log(C.r(`\nno TRDD with id '${id}' in either root\n`))
    finish(1, 'NOT-FOUND')
  }
  // TRDD-G2RJZ9T5: two files with one id. The answer is one of them; say there is the other.
  for (const other of cards) if (other.id === c.id && other !== c) console.error(`trddgrep: ${c.id} is in another file too: ${path.resolve(other.filePath)}`)
  return c
}

/**
 * Walk the blocker chain to its ROOTS — the cards that block others but are themselves
 * blocked by nothing. Those are the only things worth pushing on: everything else on the
 * chain moves for free once a root moves.
 * @param {Card} c
 * @param {Set<string>} [seen]
 * @param {number} [depth]
 * @param {RootHit[]} [out]
 * @returns {RootHit[]}
 */
function rootsOf(c, seen = new Set(), depth = 0, out = []) {
  if (seen.has(c.id)) {
    out.push({ card: c, depth, cyclic: true })
    return out
  }
  // A PROJECT-sibling card is a LEAF, never a root (TRDD-HQJDM7TH): its own blockers live in
  // the other root, so "blocked by nothing" is unknown here, not true. It is reported as a
  // cross-root holdup instead, and this branch must precede the empty-blockers test below.
  if (c.crossRoot) {
    out.push({ card: c, depth, cyclic: false, crossRoot: true })
    return out
  }
  seen.add(c.id)
  const open = openBlockers(c)
  if (open.length === 0) {
    out.push({ card: c, depth, cyclic: false })
    return out
  }
  for (const k of open) rootsOf(/** @type {Card} */ (cardOf(k)), new Set(seen), depth + 1, out)
  return out
}

/**
 * Print the blocker chain as a TREE — every node on the path gets its OWN row, in
 * order, from the card asked about down to the root cause.
 *
 * Two defects this fixes (ai-maestro#176): a card that was ITSELF blocked printed
 * only its `blocked by` header, so its blockers hung off the PREVIOUS sibling and the
 * card itself was never named; and a card naming the same blocker in BOTH `npt:` and
 * `blocked-by:` printed that blocker twice.
 *
 * `path` — the ancestors on the CURRENT branch. A card that repeats on it is a CYCLE:
 * the chain says so and stops, instead of walking forever.
 * `shown` — every card already printed in THIS chain. A blocker shared by two cards is
 * printed ONCE per chain; the set is PER CHAIN, never global, so asking about a second
 * card still shows the shared blocker under it.
 * @param {Card} c
 * @param {number} [depth]
 * @param {Set<string>} [path]
 * @param {Set<string>} [shown]
 */
function printChain(c, depth = 0, path = new Set(), shown = new Set()) {
  const pad = '  '.repeat(depth + 1)
  if (path.has(c.id)) {
    console.log(`${pad}${C.r('↻ CYCLE back to')} ${c.id} — nothing in this ring can EVER start`)
    return
  }
  if (shown.has(c.id)) {
    // Already printed ONCE in THIS chain, at whatever position it was reached first —
    // a blocker shared by two cards is printed ONCE, so the id appears once and the
    // reader is not handed two copies of the same node. The EDGE is still shown,
    // because the reader must see that this card waits on something already listed,
    // rather than an empty subtree. The id is NOT repeated here: naming it again is
    // the duplication this fix removes.
    //
    // The marker names NO direction. The FIRST occurrence of a shared blocker can be
    // DEEPER in the tree than the second one that trips this branch, so a wording
    // like "above" would assert a direction the walk does not guarantee.
    console.log(`${pad}${C.d('↺ the blocker is already shown in this chain')}`)
    return
  }
  // S12: a blocker whose frontmatter does not parse has no row to print. The edge stays visible (a reader must see that
  // something holds this card), the row does not: the card is named on stderr and the answer exits 3.
  if (c.parseError) {
    omit(c)
    console.log(`${pad}${C.r('? a blocker whose frontmatter does not parse — named on stderr')}`)
    return
  }
  // A PROJECT-sibling card is a LEAF of THIS chain (TRDD-HQJDM7TH): never descended into, and
  // never printed as ◆ ROOT — it may itself be held in its own root, which this graph cannot see.
  if (c.crossRoot) {
    shown.add(c.id)
    console.log(`${pad}${C.y('◇')} ${crossLine(c)}`)
    return
  }
  // The refs of ONE card, de-duplicated: the same blocker named in both `npt:` and
  // `blocked-by:` is ONE dependency, and the chain prints it once.
  const open = [...new Set(openBlockers(c))]
  path = new Set([...path, c.id])
  shown.add(c.id)
  if (open.length === 0) {
    console.log(`${pad}${C.g('◆ ROOT')} ${fmt(c)}`)
    if (c.column === 'human_review' || c.column === 'proposal') {
      console.log(`${pad}       ${C.y('⇒ waiting on a HUMAN decision — no agent work can move this')}`)
    }
    if (c.column === 'blocked') {
      // A `blocked` leaf with no local edge is blocked on a non-local ref (TRDD-PTFPGSLV).
      console.log(`${pad}       ${C.y('⇒ blocked on an EXTERNAL/cross-project ref — see its blocked-by (' + run + ' show ' + c.id + ')')}`)
    }
    return
  }
  // The card's OWN row — the line that was missing (ai-maestro#176). The card the
  // chain starts from is the one exception: its row is the header the caller printed.
  if (depth > 0) console.log(`${pad}${fmt(c)}`)
  console.log(`${pad}${C.d('└─ blocked by')}`)
  for (const k of open) printChain(/** @type {Card} */ (cardOf(k)), depth + 1, path, shown)
}

// Which subcommands need the graph — and, just as deliberately, which do not.
// `lint` and `validate` load their own corpus through `lib/trdd-doctor.ts`, which is
// the LINTER and walk-only by design; `help` reads nothing. The default branch
// (search) is absent on purpose too: it streams its OWN walk, because it is the one
// command that must see every body and must therefore keep none of them.
//
// `next` joined this list in TRDD-C069SK9E. It used to call `readyQueue(designDir)`,
// which walks the corpus a SECOND time through the doctor — so the one subcommand whose
// entire job is "what should I work on right now?" was the only graph question that
// could not be answered from the index. The RANKING did not move: it lives once, in
// `readyQueueFrom`, and only the feeder changed. That is what makes the walk-vs-index
// differential meaningful — the two paths run identical code over identical shapes.
if (['why', 'unblocks', 'roots', 'show', 'cat', 'board', 'next', '--key-phrase'].includes(cmd)) {
  await loadGraph()
  await refuseUnknownColumn(cards)
}

/**
 * Say every column change that followed from a dependency, so no TRDD moves in silence (3P-FLD-203).
 * @param {Extract<import('../lib/trdd-store.ts').TrddResult, { ok: true }>} res
 */
function printDependencyMoves(res) {
  if (res.dependencyMove) console.log(`${res.id}: column ${res.dependencyMove.from} -> ${res.dependencyMove.to}, as its depends-on says`)
  for (const d of res.released ?? []) {
    const what = d.moved ? `column ${d.moved.from} -> ${d.moved.to}` : 'blocked-by updated'
    console.log(`${d.id} depends on ${res.id}: ${what}  ${C.d(path.relative(process.cwd(), d.filePath))}`)
  }
}

/**
 * The text of a card below its header, or undefined when it cannot be read.
 * @param {string} id
 */
function textOf(id) {
  const t = findTrddAcrossRoots(designDir, id)
  return t && !t.parseError ? t.body : undefined
}

/**
 * The task decides what a TRDD depends on, so whoever changes its text evaluates that again in the same turn (3P-FLD-200).
 * @param {string} id
 */
function askForDependencies(id) {
  const t = findTrddAcrossRoots(designDir, id)
  if (!t) return
  const now = [t.frontmatter?.['depends-on'] ?? []].flat().join(', ')
  console.log(C.d(`  The text of ${t.id} changed. Does it still depend on the same TRDDs? depends-on: [${now}]. Correct it with \`${run} set ${t.id} depends-on "[TRDD-<id>]"\``))
}

/**
 * Print the hits of a search, capped by --limit: 25 by default, 0 = unlimited (issue 60). The cap note names what it dropped.
 * @param {{ c: Card, bodyHits: number }[]} hits
 * @param {string} question
 */
function printHits(hits, question) {
  const searchLimit = limitVal === undefined ? 25 : limit
  const shown = searchLimit === 0 ? hits : hits.slice(0, searchLimit)
  const dropped = hits.length - shown.length
  if (porcelain) {
    // Same TAB contract as `show`; the cap note goes to STDERR: stdout is the machine surface, and a consumer must still
    // learn the listing was capped.
    for (const h of shown) console.log(porcelainRow(h.c))
    if (dropped) console.error(`… and ${dropped} more (narrow the pattern)`)
    return
  }
  console.log(C.b(`\n${hits.length} match(es) for ${question}\n`))
  for (const h of shown) {
    const z = h.c.zone === 'tasks' ? C.g('open') : C.d(h.c.zone)
    console.log(`  ${fmt(h.c)} ${C.d(`[${z}${h.bodyHits ? `, ${h.bodyHits} in body` : ''}]`)}`)
  }
  if (dropped) console.log(C.d(`\n  … and ${dropped} more`))
  console.log()
}

switch (cmd) {
  case '--key-phrase': {
    const { keyPhrases, keyPhraseRefusal } = await import('../lib/trdd-key-phrases.ts')
    const bad = keyPhraseRefusal(keyPhraseVal)
    const wanted = new Set(keyPhrases(keyPhraseVal))
    if (bad || wanted.size === 0) {
      console.error(`trddgrep: could not run — ${bad ?? '--key-phrase needs a key phrase'}`)
      finish(2, 'USAGE')
    }
    const hits = cards.filter((c) => keep(c) && inColumn(c) && c.keyPhrases.some((p) => wanted.has(p))).map((c) => ({ c, bodyHits: 0 }))
    hits.sort((a, b) => Number(b.c.zone === 'tasks') - Number(a.c.zone === 'tasks'))
    if (hits.length === 0) {
      if (!porcelain) console.log(C.d(`\nno TRDD has the key phrase ${[...wanted].join(' or ')}\n`))
      if (omitted.size) exitPartial()
      finish(1, 'ANSWER')
    }
    printHits(hits, `the key phrase ${[...wanted].join(' or ')}`)
    break
  }

  case 'why': {
    const c = need(parseVerbArgs('why', argv.slice(1), { positionals: ['<id>'] }).positionals[0])
    console.log(`\n${fmt(c)}\n`)
    const open = openBlockers(c)
    if (open.length === 0) {
      // No open TRDD of this corpus holds it, but READY would be a lie while its column says `blocked`. The card itself says what
      // holds it: another project, an entry that names no TRDD, or nothing any more (TRDD-1V6YKLZ5).
      if (String(c.column) === 'blocked') {
        const { declaresDependencies, dependencyList, dependenciesFromBlockedBy, openDependencies } = await import('../lib/trdd-dependencies.ts')
        const { columnLookup } = await import('../lib/trdd-dependency-lookup.ts')
        const fm = parseTrddFile(c.filePath, /** @type {import('../lib/pillar/kinds.ts').TrddZone} */ (c.zone))?.frontmatter ?? {}
        const { deps, stuck } = declaresDependencies(fm)
          ? { deps: dependencyList(fm['depends-on']).deps, stuck: /** @type {string[]} */ ([]) }
          : dependenciesFromBlockedBy(fm['blocked-by'], (id) => findTrddAcrossRoots(designDir, id) !== null)
        const elsewhere = openDependencies(deps, columnLookup(designDir)).map((d) => d.text)
        if (stuck.length > 0) console.log(C.y(`  BLOCKED by ${stuck.join(', ')}, which is no TRDD. Create a TRDD for it and name that in depends-on\n`))
        else if (elsewhere.length > 0) console.log(C.y(`  BLOCKED by ${elsewhere.join(', ')}: another project, whose own board says what holds it there\n`))
        else console.log(C.y(`  It stands in blocked, but nothing it depends on is open. ${run} fix ${c.id} returns it to its former column\n`))
      } else {
        console.log(C.g('  READY — every prerequisite is satisfied. Nothing is holding it up.\n'))
      }
      break
    }
    printChain(c)
    const roots = rootsOf(c).filter((r) => !r.cyclic)
    /** @param {{ card: Card }[]} rs */
    const uniqOf = (rs) => [...new Map(rs.map((r) => [r.card.id, r.card])).values()]
    // A PROJECT-sibling leaf is never the ROOT CAUSE (TRDD-HQJDM7TH): it may itself be held in
    // its own root, so it is listed apart, with the command that shows its own chain.
    // S12: an unparseable blocker has no edges, so rootsOf reaches it as a leaf — omitted, named on stderr, exit 3.
    const uniq = uniqOf(roots.filter((r) => !r.crossRoot && keep(r.card)))
    const cross = uniqOf(roots.filter((r) => r.crossRoot))
    // `|| !cross.length` keeps the old output for a chain whose every root is cyclic.
    if (uniq.length || !cross.length) {
      console.log(`\n  ${C.b('ROOT CAUSE')} — move ${uniq.length === 1 ? 'this' : 'these'} and the rest follows:`)
      for (const r of uniq) console.log(`    ${fmt(r)}`)
    }
    if (cross.length) {
      console.log(`\n  ${C.b('CROSS-ROOT HOLDUPS')} — cards in the PROJECT root; this board cannot see what holds them:`)
      for (const r of cross) console.log(`    ${crossLine(r)}`)
    }
    console.log()
    break
  }

  case 'unblocks': {
    const c = need(parseVerbArgs('unblocks', argv.slice(1), { positionals: ['<id>'] }).positionals[0])
    const direct = cards.filter((x) => !done(x.id) && blockers(x).includes(c.id))
    console.log(`\n${fmt(c)}\n`)
    if (direct.length === 0) {
      console.log(C.d('  blocks nothing — finishing it frees no other card\n'))
      break
    }
    console.log(`  ${C.g(`finishing it directly unblocks ${direct.length}`)}:`)
    for (const d of direct) console.log(`    ${fmt(d)}`)
    console.log()
    break
  }

  case 'roots': {
    await sayNameFaults()
    // Every open card that blocks something and is itself blocked by nothing. This IS the
    // critical path of the whole board, and it is derived purely from the graph.
    const open = cards.filter((c) => !done(c.id) && c.zone === 'tasks')
    const blocks = new Map()
    for (const c of open) for (const k of openBlockers(c)) blocks.set(k, (blocks.get(k) ?? 0) + 1)
    const roots = [...blocks.keys()]
      .map((k) => byId.get(k))
      // S12: an unparseable card has no edges, so it can look like a root; it is omitted and named on stderr (exit 3).
      .filter((c) => c && keep(c) && openBlockers(c).length === 0)
      .sort((a, b) => (blocks.get(b.id) ?? 0) - (blocks.get(a.id) ?? 0))
    // PROJECT-sibling holdups (TRDD-HQJDM7TH): open refs that resolve only in the other root. Not
    // ROOT BLOCKERS — whether they are themselves held is visible only from their own root.
    const cross = [...blocks.keys()]
      .filter((k) => !byId.has(k))
      .map((k) => /** @type {import('../lib/pillar/card-graph.ts').OutsideCard} */ (outside(k)))
      .sort((a, b) => (blocks.get(b.id) ?? 0) - (blocks.get(a.id) ?? 0))
    if (roots.length === 0 && cross.length === 0) {
      console.log(C.g('\nno root blockers — nothing on the board is waiting on anything\n'))
      break
    }
    if (roots.length) console.log(C.b('\nROOT BLOCKERS — the critical path. Everything else moves once these do.\n'))
    for (const r of capped(roots)) {
      const human = r.column === 'human_review' || r.column === 'proposal' || r.zone === 'proposals'
      // Zero local edges + column `blocked` = blocked on a non-local ref (TRDD-PTFPGSLV):
      // still the local board's root, but moving it means moving the EXTERNAL blocker.
      const ext = r.column === 'blocked'
      console.log(`  ${fmt(r)}`)
      console.log(`      ${C.g(`holds up ${blocks.get(r.id)}`)}${human ? '  ' + C.y('⇒ needs a HUMAN decision') : ''}${ext ? '  ' + C.y('⇒ itself blocked on an EXTERNAL/cross-project ref (' + run + ' show ' + r.id + ')') : ''}`)
    }
    // Already sorted by how much each root holds up, so a cap keeps the WORST ones —
    // the property that makes truncating this list defensible at all.
    const rootsNote = droppedNote(roots, '(sorted worst-first; --limit 0 for all)')
    if (rootsNote) console.log(rootsNote)
    if (cross.length) {
      console.log(C.b('\nCROSS-ROOT HOLDUPS — cards in the PROJECT root that hold up cards here; their own chains live in that root.\n'))
      for (const r of cross) {
        console.log(`  ${crossLine(r)}`)
        console.log(`      ${C.g(`holds up ${blocks.get(r.id)}`)}`)
      }
    }
    console.log()
    break
  }

  case 'next': {
    await sayNameFaults()
    // Ranked by `lib/trdd-doctor.ts`'s ONE ranker, over the graph this tool already
    // loaded — index-backed when there is an index. The cards are mapped to the ranker's
    // shape by `readyQueueInput` (lib/pillar/card-graph.ts).
    const q = readyQueueFrom(
      readyQueueInput(/** @type {import('../lib/pillar/card-graph.ts').Card[]} */ (cards)),
      // A ref outside this graph resolves in the PROJECT sibling (TRDD-HQJDM7TH), lookup-only:
      // an OPEN PROJECT npt/blocked-by holds the LOCAL card, and the sibling is never ranked.
      outside,
    ).filter(inColumn)
    // S12: an unparseable card never ranks (its column reads as (none), which is no working column), so no row of one
    // can print here. But its REAL column is unknown and it may be ready work this list cannot show, so every OPEN one
    // is named on stderr and the answer exits 3.
    for (const c of cards) if (c.parseError && c.zone !== 'archived') omit(c)
    if (q.length === 0) {
      // Under --porcelain stdout is records only (TRDD-SD945Q0A), so an empty queue prints nothing there and says why
      // on stderr — the same split the search miss and the capped board use.
      const say = porcelain ? console.error : console.log
      // TRDD-MQP1HTX3: with no TRDD at all, "every open card waits" is false. Exit 0: nothing failed, and nothing is ready.
      if (cards.length === 0) {
        say(C.y(`\nNOTHING IS READY — there is no TRDD under ${designDir}\n`))
        break
      }
      if (columnVal !== undefined) {
        say(C.y(`\nno ready card in column ${JSON.stringify(columnVal)}\n`))
        break
      }
      // When every open holdup is a PROJECT-sibling card, "check for a cycle" is wrong advice:
      // nothing here can move until that board does, so name it (TRDD-HQJDM7TH).
      const open = cards.filter((c) => c.zone !== 'archived' && !done(c.id) && !c.parseError)
      const holdups = new Set(open.flatMap(openBlockers))
      // Nothing waits: the TRDDs are closed, or the open ones stand where no work is picked up (a proposal, a review). WHY said
      // apart: advice to look for a cycle sends the reader after one that cannot be there (TRDD-MQP1HTX3).
      if (holdups.size === 0) {
        say(C.y(`\nNOTHING IS READY — ${open.length === 0 ? 'every TRDD is closed' : `no open TRDD waits on another, and none of the ${open.length} stands in a column that work is picked from`}\n`))
        break
      }
      const xroots = [...new Set([...holdups].map((k) => (byId.has(k) ? null : /** @type {import('../lib/pillar/card-graph.ts').OutsideCard} */ (outside(k)).crossRoot)))]
      if (!xroots.includes(null)) {
        say(C.y(`\nNOTHING IS READY — every holdup is a card in the PROJECT root. Work that board: ${xroots.map((d) => `${run} --design-dir ${d} next`).join(' ; ')}\n`))
        break
      }
      say(C.y(`\nNOTHING IS READY — every open card waits on another. Check for a cycle: ${run} roots\n`))
      break
    }
    if (porcelain) {
      // THE `next --porcelain` ROW (TRDD-SD945Q0A), read by the assignment mod of TRDD-8JXC8AJL. Measured before: it
      // printed the human layout below (ANSI codes even into a pipe, a header, titles cut at 54 characters). Now one TAB
      // row per card of the SAME ranked, capped list the text prints, so the two orders cannot diverge:
      // path<TAB>id<TAB>column<TAB>zone<TAB>unblocks<TAB>title. It is porcelainRow's five fields with the rank inserted
      // before the title, which stays LAST so a rogue tab in it cannot shift the machine fields. A cap speaks on stderr.
      for (const r of capped(q)) {
        const c = byId.get(r.id)
        console.log([path.resolve(c.filePath), r.id, r.column, c.zone, r.unblocks, r.title].join('\t'))
      }
      if (limit > 0 && q.length > limit) console.error(`… and ${q.length - limit} more (--limit 0 for all)`)
      break
    }
    console.log(C.b(`\nREADY — ${q.length} card(s), ranked by how much finishing them frees\n`))
    for (const r of capped(q)) {
      const lev = r.unblocks > 0 ? C.g(`unblocks ${r.unblocks}`) : C.d('unblocks 0')
      console.log(`  ${C.b(r.id.padEnd(9))} ${C.d(`P${r.priority ?? '?'}`)} ${String(r.column).padEnd(13)} ${lev.padEnd(22)} ${String(r.title).slice(0, 54)}`)
    }
    const nextNote = droppedNote(q, '(ranked; --limit 0 for all)')
    if (nextNote) console.log(nextNote)
    console.log()
    break
  }

  case 'show': {
    const c = need(parseVerbArgs('show', argv.slice(1), { positionals: ['<id>'] }).positionals[0])
    // Under a body-scope flag the BODY decides whether this card answers AT ALL, so it is
    // read before anything is printed — the porcelain record included. A card with no
    // design body is not a match for a design question, and exiting 1 is the answer the
    // trichotomy already gives an empty search.
    let scoped = null
    if (bodyScope !== 'all') {
      const pre = parseTrddFile(c.filePath, c.zone)
      if (!pre) {
        console.log(C.r('\n  the file moved mid-command (a concurrent git mv) — re-run\n'))
        break
      }
      scoped = bodySlice(pre.body ?? '')
      if (scoped === null) {
        console.error(
          `trddgrep: ${c.id} has no design body — the file carries no ${DESIGN_DIVIDER} divider ` +
            `(plain \`show ${c.id}\`, with no flag, prints the whole body)`,
        )
        finish(1, 'NOT-FOUND')
      }
    }
    if (json) {
      // `show <id> --json` — ONE JSON object, a frozen machine contract the janitor reads instead of its own card parser
      // (TRDD-E5TV4T47). The key set is the contract (additive-only), pinned by tests/janitor-contracts.test.mjs:
      // id, path (absolute), column, zone, title, frontmatter, the derived ref arrays, and the WHOLE STATE block (never the
      // 30-line slice the human view prints) or null. `frontmatter` is the UNTYPED parse (TRDD-7UVVT1Q8,
      // parseFrontmatterUntyped in lib/gray-matter-nocache.ts): every scalar is a string (quotes decoded, a date or a number
      // stays its text), a sequence an array, a mapping an object, comments dropped; a bare `key:` is null, `key: ~` is
      // "~" and `key: null` is "null". The ref arrays: `blocked-by`, `npt` and `eht` keep file order, a well-formed
      // local ref normalized to its 8-char id, anything else (gh:, cross-project, decision:, a malformed local ref such as
      // TRDD-12) as written; never null. `implementation-commits` are SHAs, so they are only trimmed — refList would upcase
      // them and cut them to 8 characters.
      const t = parseTrddFile(c.filePath, c.zone)
      if (!t) {
        console.error(`trddgrep: ${c.id} moved mid-command (a concurrent git mv) — re-run`)
        finish(2, 'STALE')
      }
      if (t.parseError) {
        // S12: `need()` already refused a card the graph saw unparseable; this is the file changed since the walk.
        exitUnparsed(c, t.parseError)
      }
      const { refValues } = await import('../lib/trdd-vocabulary.ts')
      const fm = t.frontmatter ?? {}
      const state = stateMatch(t.body ?? '')
      // The ONE file is re-read for the untyped parse because PillarDocument keeps no raw text on purpose (retaining it per
      // document was the 10^5 memory incident, lib/pillar/store.ts). The re-read text goes through the SAME language-fence
      // refusal as the typed parse, so a file swapped in between the two reads is refused here, never parsed.
      let raw
      try {
        raw = fs.readFileSync(t.filePath, 'utf8')
      } catch (err) {
        if (/** @type {NodeJS.ErrnoException} */ (err)?.code !== 'ENOENT') throw err
        console.error(`trddgrep: ${c.id} moved mid-command (a concurrent git mv) — re-run`)
        finish(2, 'STALE')
      }
      let frontmatter
      try {
        frontmatter = parseFrontmatterUntyped(raw, t.filePath)
      } catch (err) {
        // S12: the card row is omitted (stdout stays empty), the file is named on stderr, exit 3 — the same answer the
        // board gives this card. Reached when the FAILSAFE read refuses what the typed read accepted (!!int and kin).
        exitUnparsed(c, /** @type {Error} */ (err)?.message ?? err)
      }
      // The ref arrays still read the PARSED value (a flow list is a list there). A local ref is normalized ONLY when it
      // normalizes to a well-formed id (8 base36 characters, optionally a v1 -NPT-/-EHT- slug): normalizeTrddRef cuts
      // `TRDD-12` to "12", which names no card, so a malformed ref is kept as written for the consumer to see.
      /** @param {string} r */
      const asWrittenUnlessLocal = (r) => {
        if (classifyBlockerRef(r) !== 'local') return r
        const id = normalizeTrddRef(r)
        return /^[A-Z0-9]{8}(?:-(?:NPT|EHT)-.*)?$/.test(id) ? id : r
      }
      console.log(JSON.stringify({
        id: c.id,
        path: path.resolve(c.filePath),
        column: c.column,
        zone: c.zone,
        title: c.title,
        frontmatter,
        'blocked-by': refValues(fm['blocked-by']).map(asWrittenUnlessLocal),
        npt: refValues(fm.npt).map(asWrittenUnlessLocal),
        eht: refValues(fm.eht).map(asWrittenUnlessLocal),
        'implementation-commits': refValues(fm['implementation-commits']),
        state: state ? state[1].trim() : null,
      }))
      break
    }
    if (porcelain) {
      console.log(porcelainRow(c))
      break
    }
    console.log(`\n${fmt(c)}`)
    console.log(C.d(`  ${path.relative(process.cwd(), c.filePath)}`))
    const ob = openBlockers(c)
    if (ob.length) console.log(`  ${C.r('blocked by')} ${ob.join(', ')}   ${C.d('(' + run + ' why ' + c.id + ')')}`)
    // The body is read HERE, for this ONE card — the walk above kept none. Through
    // the same store, so the semantics are the walk's: null means the file was
    // `git mv`d between the walk and now (benign, and worth saying out loud), while
    // every other read fault throws instead of reading as "no STATE block".
    const fresh = bodyScope === 'all' ? parseTrddFile(c.filePath, c.zone) : { body: /** @type {string} */ (scoped) }
    if (!fresh) {
      console.log(C.r('\n  the file moved mid-command (a concurrent git mv) — re-run\n'))
      break
    }
    if (bodyScope === 'design') {
      // The design body is what was ASKED for — print it, not a STATE block extracted
      // from it. (A STATE block belongs to the original body; 3P-TRDD-13 puts the design
      // after the divider.)
      console.log(C.b(`\n  ⏵ DESIGN BODY (after ${DESIGN_DIVIDER})\n`))
      for (const l of fresh.body.trim().split('\n')) console.log(`  ${l}`)
      console.log()
      break
    }
    // #165: a card with NO divider has no design half hidden behind a marker — the STATE
    // extraction below is a SUMMARY of a body that is also readable in full elsewhere (via
    // `--design-body`/`--no-design-body` on a divided card). Without a divider there is no
    // "elsewhere": summarizing down to just STATE (or to nothing, absent a STATE block)
    // silently dropped the rest of the card — a 254-line acceptance-checklist card rendered
    // as 20 lines. So a no-divider card renders whole; only a divided card gets the summary.
    // #167 review: ONE divider predicate — `bodyScope === 'all'` is still required here
    // because `bodySlice` short-circuits to "has a divider" for any OTHER scope (it has
    // already sliced the body down to one side of it by then), so calling it unguarded
    // would read as "yes" under `--no-design-body` regardless of the real body.
    const hasDivider = bodyScope === 'all' && hasDesignDivider(fresh.body)
    if (bodyScope === 'all' && !hasDivider) {
      console.log(C.b('\n  ⏵ BODY (no design-body divider — full card shown)\n'))
      for (const l of fresh.body.trim().split('\n')) console.log(`  ${l}`)
      console.log()
      break
    }
    // The STATE block is AUTHORITATIVE on resume — it supersedes the body, so it is the
    // only part worth printing by default.
    // #167: STATE_HEADING_SOURCE is anchored + tightened (line-start `m` flag; STATE must
    // not be followed by a word char or hyphen) so `## STATE-notes`/`## Statement of
    // work`/`### STATE` are never mistaken for the STATE block — the SAME pattern the
    // `append` verb's STATE alias uses to locate this exact heading (lib/trdd-store.ts).
    // #167 follow-up: the tail used to be `(?=\n## |\n$)` — under the `m` flag `\n$` also
    // matches a BLANK line, so a two-paragraph STATE block truncated at its first blank
    // line. `(?![\s\S])` only matches the true end of the string, so the capture now runs
    // to the next `## ` heading or the actual end of the body, whichever comes first.
    const state = stateMatch(fresh.body)
    if (state) {
      console.log(C.b('\n  ⏵ STATE (authoritative — supersedes the body)\n'))
      for (const l of state[1].trim().split('\n').slice(0, 30)) console.log(`  ${l}`)
    } else {
      console.log(C.d('\n  (no STATE block — read the file)'))
    }
    console.log()
    break
  }

  // The whole file as it is, for a reader that wants the text and not a summary (TRDD-2TLAWBAP). A TRDD whose header does not parse is printed
  // too: reading it is the first step of its repair.
  case 'cat': {
    const { positionals } = parseVerbArgs('cat', argv.slice(1), { positionals: ['<id>'] })
    const c = byId.get(normalizeTrddRef(positionals[0]))
    if (!c) need(positionals[0])
    for (const other of cards) if (other.id === c.id && other !== c) console.error(`trddgrep: ${c.id} is in another file too: ${path.resolve(other.filePath)}`)
    // TRDD-FPKNRX44: the file, once. Only two of the parser messages end with it.
    if (c.parseError) console.error(`trddgrep: the header of ${c.id} does not parse: ${oneLine(path.resolve(c.filePath))} — ${withoutFile(c.parseError, c.filePath).split("\n")[0]}`)
    process.stdout.write(fs.readFileSync(c.filePath))
    break
  }

  case 'board': {
    await sayNameFaults()
    if (porcelain) {
      // THE BARE `--porcelain` LISTING (TRDD-E5TV4T47): one porcelainRow per card, the janitor card reader. Measured
      // before: `trddgrep --porcelain` printed the human board (ANSI, headings, tasks/ only, 20 per column). Now EVERY card
      // the graph holds — every zone, so a consumer filters on the zone field — sorted by zone order then path: the index
      // and the walk may hand the cards over in different orders, and a machine listing must not depend on which answered.
      // Uncapped unless --limit is GIVEN; a cap or an empty --column filter speaks on stderr only, stdout is records.
      /** @param {string} z */
      const zoneRank = (z) => /** @type {readonly string[]} */ (TRDD_ZONES).indexOf(z)
      const rows = cards
        // S12: a card whose frontmatter does not parse is omitted (stderr names it, exit 3), whatever --column asks.
        .filter((c) => keep(c) && inColumn(c))
        .sort((a, b) => zoneRank(a.zone) - zoneRank(b.zone) || (a.filePath < b.filePath ? -1 : a.filePath > b.filePath ? 1 : 0))
      const shown = limitVal === undefined ? rows : capped(rows)
      for (const c of shown) console.log(porcelainRow(c))
      if (shown.length < rows.length) console.error(`… and ${rows.length - shown.length} more (--limit 0 for all)`)
      if (rows.length === 0 && columnVal !== undefined) console.error(`trddgrep: no cards in column ${JSON.stringify(columnVal)}`)
      break
    }
    /** @type {Map<string, Card[]>} */
    const grouped = new Map()
    for (const c of cards) {
      if (c.zone !== 'tasks') continue
      // S12: an unparseable card has no column to file it under — omitted, named on stderr, exit 3. Ahead of the
      // --column test on purpose: its real column is unknown, so it may be exactly the column that was asked for.
      if (c.parseError) {
        omit(c)
        continue
      }
      if (!inColumn(c)) continue
      if (!grouped.has(c.column)) grouped.set(c.column, [])
      const bucket = /** @type {Card[]} */ (grouped.get(c.column))
      bucket.push(c)
    }
    const n = [...grouped.values()].reduce((a, b) => a + b.length, 0)
    // An empty board under a filter must not look like an empty board: "no cards match
    // this column" and "the corpus has no open work" are different answers.
    if (n === 0 && columnVal !== undefined) {
      console.log(
        C.y(`\nno open cards in column ${JSON.stringify(columnVal)}`) +
          C.d(` — \`${run} board\` lists every column\n`),
      )
      break
    }
    const filtered = columnVal !== undefined ? `, column ${columnVal}` : ''
    console.log(C.b(`\n${n} open cards (design/tasks${filtered})\n`))
    for (const [col, cs] of [...grouped].sort((a, b) => b[1].length - a[1].length)) {
      const head = col === '(none)' ? C.r('(NO COLUMN — INVISIBLE TO THE BOARD)') : C.b(col.toUpperCase())
      // The heading count is the column's TRUE size, never the shown count — it is what
      // makes the board's shape readable even where the listing under it stops early.
      console.log(`═══ ${head} (${cs.length})`)
      // Numeric, unprioritised last, through the ONE comparator `next` uses too (TRDD-60F1KFYY):
      // a text compare put P10 before P2. Ties keep the order the cards arrive in (walk or index) — the sort is stable.
      const sorted = cs.sort((a, b) => comparePriority(a.priority, b.priority))
      for (const c of capped(sorted)) {
        const blk = openBlockers(c).length
        console.log(`  ${fmt(c)}${blk ? '  ' + C.r(`⛔${blk}`) : ''}`)
      }
      const note = droppedNote(sorted, `(--column ${col} for this one, --limit 0 for all)`)
      if (note) console.log(note)
      console.log()
    }
    break
  }

  // ---- the WRITE GATE half, so one tool both retrieves and validates (memgrep's shape) ----
  // `lint` is for a human: findings grouped by rule, worst first.
  // `validate` is for a machine: one TAB row per finding, so `cut -f2` and `awk -F'\t'` are
  // exact. Greppability is a PROMISED property of that output, not an accident of it — a
  // consumer that split on prose would break the next time a message is reworded, which is
  // why the row is keyed on the stable CODE and never on the message text.
  // `doctor` is an ALIAS for `lint`, not a fourth thing: the repo-local script was called
  // `trdd-doctor`, so that is the word an agent carries (`trddgrep doctor` runs `lint`, TRDD-YRUHOPQ9) — and no
  // `trdd-doctor` name is distributed, by design (one tool per corpus, four names total).
  // An alias costs a line; a name an agent guesses and does not find costs the tool.
  case 'doctor':
  case 'lint':
  case 'validate': {
    const { lintCorpus } = await import('../lib/trdd-doctor.ts')
    const report = lintCorpus(designDir)
    // NON-VACUITY, in the GATE itself. The vitest suite has asserted
    // `scanned > 100` before checking for errors since it was written; the tool
    // that humans and agents actually run had no such guard, so an empty read
    // certified a clean corpus. Zero scanned is "could not run", never "clean".
    if (report.scanned === 0) {
      console.error(
        `trddgrep: scanned 0 TRDDs under ${designDir} — refusing to certify a corpus it never read`,
      )
      finish(2, 'NOT-FOUND')
    }
    const strict = argvOptions.includes('--strict')
    // The exit code answers "did what was ASKED FOR turn up anything", not "is the whole
    // corpus clean" — `--min-severity error` with zero errors present exits 0, same as a
    // clean corpus, because from that query's point of view nothing was found. Recomputed
    // from the FILTERED set for exactly that reason: the unfiltered `report.errors` would
    // report exit 1 for a query that printed nothing, which is the silent-drop bug this
    // whole flag exists to fix, wearing a different hat.
    let shown = filterFindings(report.findings)
    let scanned = report.scanned
    if (lintId !== undefined) {
      // WHY the corpus is linted and then narrowed, not the one card linted alone (TRDD-A7S8L4AD, #30): the cross-card
      // rules (duplicate id, dangling or terminal blocked-by/npt/eht/parent-trdd, a PROJECT card citing a LOCAL one) are
      // decided over the whole corpus. The id resolves as `show` does (normalizeTrddRef, case-insensitive, any zone of
      // THIS corpus), but an unknown id is a could-not-run (2), not `show`'s not-found (1): a lint verdict of 0 or 1
      // must never be given for a card that does not exist. Findings filed under no card (UNPARSEABLE, a legacy
      // folder) are counted on stderr and neither shown nor allowed to set the exit code, so the verdict is the card's.
      const { findingsOfCard } = await import('../lib/trdd-doctor.ts')
      const cardId = normalizeTrddRef(lintId)
      // TRDD-T2D3IT36: the ids come from the walk lintCorpus already made; a second loadCorpus read every card of the corpus again.
      const cardIds = new Set(report.cardIds)
      if (!cardIds.has(cardId)) {
        console.error(`trddgrep: no TRDD with id '${lintId}' under ${designDir} — nothing to lint`)
        finish(2, 'NOT-FOUND')
      }
      const narrowed = findingsOfCard(shown, cardIds, cardId)
      shown = narrowed.kept
      scanned = 1
      if (narrowed.corpusLevel.length > 0) console.error(`trddgrep: ${narrowed.corpusLevel.length} corpus-level finding(s) not shown; run lint without an id`)
    }
    const shownErrors = shown.filter((f) => f.severity === 'error').length
    const shownWarnings = shown.length - shownErrors

    // WHY `lint --porcelain` shares this branch (TRDD-AQZJL7AV, issue #35): the grouped text view is lossy for a reader that is not a human; the TAB rows list every finding. The exit code is the same formula as lint's.
    if (cmd === 'validate' || porcelain) {
      // SEV ⇥ CODE ⇥ id ⇥ path ⇥ message. No colour: this is piped, not read.
      for (const f of shown) {
        console.log([f.severity.toUpperCase(), f.rule, f.id, path.relative(process.cwd(), f.filePath), f.message].join('\t'))
      }
      finish(shownErrors > 0 || (strict && shownWarnings > 0) ? 1 : 0, 'ANSWER')
    }

    if (shown.length === 0) {
      // TRDD-T2D3IT36: the clean line names the card by its normalized id, never the spelling typed (a lower-case or TRDD- prefixed id).
      console.log(C.g(`✓ ${lintId === undefined ? `${scanned} TRDDs` : `TRDD ${normalizeTrddRef(lintId)}`} — ${minSeverityVal || ruleFilter ? 'no findings match the filter' : lintId === undefined ? 'corpus is clean' : 'card is clean'}`))
      process.exit(0)
    }
    const byRule = new Map()
    for (const f of shown) {
      if (!byRule.has(f.rule)) byRule.set(f.rule, [])
      byRule.get(f.rule).push(f)
    }
    console.log(C.b(`\n${scanned} scanned · ${C.r(`${shownErrors} error`)} · ${C.y(`${shownWarnings} warn`)}\n`))
    // Errors first, then by volume: a single ERROR outranks ninety warnings, because the
    // error is what a gate refuses on and the warnings are a migration chore.
    const order = [...byRule].sort((a, b) =>
      (a[1][0].severity === b[1][0].severity ? 0 : a[1][0].severity === 'error' ? -1 : 1) || b[1].length - a[1].length)
    for (const [rule, fs_] of order) {
      const sev = fs_[0].severity === 'error' ? C.r('ERROR') : C.y('WARN ')
      console.log(`${sev} ${C.b(rule)} ×${fs_.length}${fs_[0].autofixable ? C.g(' [--fix]') : ''}`)
      // WHY (TRDD-AQZJL7AV, issue #35): lint hid findings with no way to see them — the header was cut at 150 chars, only 6 entries
      // per rule showed, and an entry dropped its own message (rules like META-MISSING carry a different message per card).
      // The default view keeps 6 per rule; an explicit --limit N caps at N and 0 shows all; an entry prints its message when it differs from the header.
      const perRule = limitVal === undefined ? 6 : limit === 0 ? fs_.length : limit
      const headMessage = fs_[0].message
      console.log(`      ${C.d(headMessage)}`)
      for (const f of fs_.slice(0, perRule)) console.log(`      · ${f.id.padEnd(9)} ${C.d(path.relative(process.cwd(), f.filePath))}${f.message === headMessage ? '' : `  ${C.d(f.message)}`}`)
      if (fs_.length > perRule) console.log(C.d(`      … and ${fs_.length - perRule} more (--limit 0 shows all)`))
      console.log()
    }
    finish(shownErrors > 0 || (strict && shownWarnings > 0) ? 1 : 0, 'ANSWER')
  }
  break

  // ---- the INDEX's own health (TRDD-C4YJAUD9) ----
  //
  // This is the REPAIRER half. The server's sweep detects and deliberately cannot fix
  // (`3P-IDX-07`, and an index file does not record its corpus root so it could never rebuild), while this
  // command is the only path that HOLDS the corpus path — so it is the only one that can.
  // It is also the ONLY verification a standalone repo user with no ai-maestro server
  // running will ever get, which is why it exists even though the sweep covers the host.
  //
  // `--repair` adds no deletion code: it asks `openIndex` for the FULL depth and lets the
  // ALREADY-TESTED self-heal do the work. A second "is this healable?" decision is exactly
  // what drifted apart once before and cost a healthy index (see NEVER_HEALED).
  case 'index-verify': {
    const all = argvOptions.includes('--all')
    const repair = argvOptions.includes('--repair')
    const takeOver = argvOptions.includes('--take-over-foreign')
    const prune = argvOptions.includes('--prune')
    if (takeOver && !repair) {
      console.error(`${run}: usage: index-verify --repair --take-over-foreign (--take-over-foreign is only valid together with --repair)`)
      finish(2, 'USAGE')
    }
    if (all && repair) {
      console.error('trddgrep: --repair is per-corpus (it needs the corpus path); --all is detect-only')
      finish(2, 'USAGE')
    }
    // --prune (#40, TRDD-CY4QWRLD): drop the registry entries that can never be a host corpus again (a `missing`
    // entry whose root is still gone, and any entry of a temp root or a scratch *_dev folder), and clear a mark whose corpus returned. It runs
    // BEFORE the sweep below reads the registry, so the sweep sees the pruned list; it runs whether or not --all
    // is given, because the registry is host-wide either way. The registry is a cache, so a failure is one warning.
    if (prune) {
      try {
        const { pruneMissingFromRegistry, readRegistry } = await import('../lib/pillar/registry.ts')
        const pruned = await pruneMissingFromRegistry()
        const after = await readRegistry()
        const left = after.ok ? Object.keys(after.corpora).length : 0
        console.log(`pruned ${pruned.length} registry entries (${left} still listed)`)
      } catch (err) {
        console.error(`trddgrep: corpus registry not pruned — ${/** @type {Error} */ (err)?.message ?? err}`)
      }
    }
    // LAZY + guarded, like `tryIndex`: node:sqlite may be unavailable on an older Node, and a
    // health command that dies because its own dependency is unavailable has told the
    // operator nothing about the thing they asked about.
    /** @type {typeof import('../lib/pillar/index-verify.ts')} */
    let mod
    try {
      mod = await import('../lib/pillar/index-verify.ts')
      // The module loads without node:sqlite (lazy loader): unavailability shows up here, at call time.
      const { loadSqlite } = await import('../lib/pillar/sqlite-loader.ts')
      loadSqlite()
    } catch (err) {
      // One line: the SqliteUnavailableError message already names node:sqlite and FTS5 and the corpus being unaffected.
      console.error(
        /** @type {NodeJS.ErrnoException} */ (err)?.code === 'sqlite-unavailable'
          ? `trddgrep: ${/** @type {Error} */ (err).message}`
          : `trddgrep: cannot load the index verifier — ${/** @type {Error} */ (err)?.message ?? err}`,
      )
      finish(2, 'FAILED')
    }

    // EXIT CODES follow the trichotomy, and `2` OUTRANKS `1` when both occur — grep's own
    // precedence (`grep pat readable unreadable` exits 2 even though it matched). "I could
    // not finish looking" must not be reported as "I looked and here is the verdict".
    /** @type {Partial<Record<import('../lib/pillar/index-verify.ts').IndexVerifyState, number>>} */
    const rank = { ok: 0, behind: 1, downgrade: 1, 'foreign-builder': 1, damaged: 1, busy: 2, unreadable: 2 }
    /** @param {import('../lib/pillar/index-verify.ts').IndexVerdict} v */
    const describe = (v) => {
      const base = `${path.basename(v.file)}: ${C.b(v.state)}`
      const why = v.faults.length ? v.faults.map((f) => `${f.code}: ${f.detail}`).join('; ') : (v.detail ?? '')
      return why ? `${base} — ${why}` : base
    }

    if (all) {
      // Sweep the index files of this corpus, the USER one and every non-missing registry corpus (the startup registry
      // hook already marked vanished corpora: index-verify is a registry write verb, so a vanished corpus is listed, never placed).
      // A scratch copy that an older version registered is no part of the sweep (TRDD-16S4BFQT).
      const { indexFileFor } = await import('../lib/pillar/state-dir.ts')
      const { userDesignRoot } = await import('../lib/pillar/user-design-root.ts')
      const { inScratchDevFolder, readRegistry } = await import('../lib/pillar/registry.ts')
      const reg = await readRegistry()
      if (!reg.ok) console.error(`trddgrep: corpus registry unreadable (${reg.error}) — sweeping this corpus and the USER one only`)
      // Missing corpora stay LISTED (never dropped): their index is not swept, but the operator sees them.
      if (reg.ok) for (const [k, e] of Object.entries(reg.corpora)) if (e.missing) console.log(C.y(`registry corpus ${k} is missing (since ${e.missing})`))
      // The in-tree LOCAL folder (<project>/.claude/local/design) is SKIPPED, never placed: WHY, it never gets an index (LOCAL
      // build rule, isInTreeLocal is the predicate resolveIndex uses), so placing it would only compute a slug path no build
      // uses, and a bad CLAUDE_PROJECT_DIR (ELOOP) would turn the sweep into exit 2 over a corpus with no index to verify.
      // WHY no per-corpus catch here: after that skip indexFileFor cannot throw. Its user and project branches are path joins,
      // its only thrower is typedProjectDir on the in-tree layout (the exact layout isInTreeLocal filters out), and a vanished
      // corpus is already marked missing. A throw here would be a new bug, so it reaches the top-level handler (exit 2).
      const { isInTreeLocal } = await import('../lib/pillar/index-decision.ts')
      const registered = reg.ok ? Object.values(reg.corpora).filter((e) => !e.missing && !inScratchDevFolder(e.path)).map((e) => e.path) : []
      const corpora = [designDir, userDesignRoot(), ...registered].filter((c) => !isInTreeLocal(c))
      // The dir-level Set dedupes: distinct corpora, or two spellings of one, can share one index folder (every USER root maps
      // to ~/.claude/3-pillars/design).
      const dirs = [...new Set(corpora.map((c) => path.dirname(indexFileFor(c))))]
      const rs = dirs.map((dir) => mod.runIndexVerifySweep({ dir }))
      const r = { dir: dirs.join(', '), verdicts: rs.flatMap((x) => x.verdicts), recorded: rs.flatMap((x) => x.recorded) }
      if (r.verdicts.length === 0) {
        console.log(C.d(`\nno index files under ${r.dir} — nothing has been indexed on this host yet\n`))
        break
      }
      console.log(C.b(`\n${r.verdicts.length} index(es) under ${r.dir}\n`))
      let worst = 0
      for (const v of r.verdicts) {
        const colour = v.state === 'ok' ? C.g : v.state === 'damaged' ? C.r : C.y
        console.log(`  ${colour(describe(v))}`)
        const past = mod.lastHeal(v.file)
        if (past) console.log(C.d(`      ${past}`))
        worst = Math.max(worst, rank[v.state] ?? 2)
      }
      if (r.recorded.length) console.log(C.y(`\n  ${r.recorded.length} newly recorded in the heal ledger`))
      console.log()
      finish(worst, worst === 2 ? 'FAILED' : 'ANSWER')
    }

    const { indexFileFor } = await import('../lib/pillar/state-dir.ts')
    let file
    try {
      file = indexFileFor(designDir)
    } catch (err) {
      // indexFileFor throws on a path it cannot place (an in-tree LOCAL corpus with a bad CLAUDE_PROJECT_DIR); report it on one line, never crash with a stack.
      console.error(`trddgrep: ${/** @type {Error} */ (err)?.message ?? err}`)
      finish(2, 'FAILED')
    }

    // "No index yet" is the NORMAL state before the first index-backed query, not a fault.
    // Reporting it as unreadable (which is what `fileMustExist` produces) would make a
    // clean cold repo look broken.
    const fsm = await import('fs')
    if (!fsm.existsSync(file)) {
      if (!repair) {
        console.log(C.d(`\nno index for this corpus yet — built on the first index-backed query\n  ${file}\n`))
        break
      }
      console.log(C.d(`no index yet — building it: ${file}`))
    }

    if (repair) {
      // Same build decision as every other opener (corpus test, ignore check, LOCAL build rule): --repair never builds an index the verbs would not.
      const { resolveIndex } = await import('../lib/pillar/index-decision.ts')
      const decision = resolveIndex(designDir, 'build')
      if (decision.warning) console.error(`trddgrep: ${decision.warning}`)
      if (decision.kind === 'none') {
        console.error(`trddgrep: no index for this corpus (${decision.reason}); nothing to repair`)
        finish(2, 'FAILED')
      }
      const { openIndex } = await import('../lib/pillar/index-db.ts')
      const { syncIndex } = await import('../lib/pillar/index-build.ts')
      const { TRDD_KIND } = await import('../lib/pillar/kinds.ts')
      const { readHealLedger } = await import('../lib/pillar/index-db.ts')
      const before = readHealLedger(mod.ledgerFileFor(file)).length
      // FULL depth on purpose: this is the one caller that WANTS the expensive pass on an
      // already-current index, because finding damage is the entire point of being asked.
      let db
      try {
        // takeoverForeign only for --repair --take-over-foreign on THIS corpus's index (user decision): deleting another
        // binary's index is destructive, so plain --repair never does it. Never under --all (exits 2 above), never a sweep.
        db = openIndex(file, { verify: 'full', takeoverForeign: takeOver })
      } catch (err) {
        // A busy takeover is contention, not a crash: say so and exit 2 (could not finish), file untouched.
        if (/** @type {{ fault: import('../lib/pillar/index-db.ts').IndexFault }} */ (err)?.fault?.code === 'busy') {
          console.error(`${path.basename(file)}: busy — another writer holds it; retry`)
          finish(2, 'FAILED')
        }
        if (/** @type {{ fault: import('../lib/pillar/index-db.ts').IndexFault }} */ (err)?.fault?.code === 'foreign-builder') {
          // Already taking over: the takeover itself declined (the file at the path changed inode under us), so
          // "rerun with --take-over-foreign" would be advice the user just followed. The same text also covers another builder re-creating the foreign index right after our delete (at-most-once), where a bare "retry" would re-enter a ping-pong, so the message tells the user to stop other users of the index first.
          if (takeOver) {
            console.error(`${path.basename(file)}: the index changed while it was being taken over (another process replaced or re-created it). Stop every other process that has this index open, then run the command again.`)
            finish(2, 'FAILED')
          }
          const { SCHEMA_DIGEST } = await import('../lib/pillar/index-db.ts')
          const theirs = /digest (\d+)/.exec(/** @type {{ fault: import('../lib/pillar/index-db.ts').IndexFault }} */ (err).fault.detail ?? '')?.[1] ?? '?'
          console.error(
            `${path.basename(file)}: built by another trddgrep binary (stamp ${theirs}, ours ${SCHEMA_DIGEST}). Stop every other process that has this index open, then run the command again with --repair --take-over-foreign to delete and rebuild it, or it can corrupt the rebuilt index`,
          )
          finish(2, 'FAILED')
        }
        throw err
      }
      try {
        const s = syncIndex(db, designDir, TRDD_KIND)
        console.log(C.g(`\n✓ repaired/rebuilt — ${s.records ?? 0} record(s), ${s.edges ?? 0} edge(s) synced`))
      } finally {
        db.close()
      }
      const after = readHealLedger(mod.ledgerFileFor(file))
      if (after.length > before) {
        console.log(C.y(`  heal recorded: ${after[after.length - 1].reason}`))
        for (const f of after[after.length - 1].faults) console.log(C.d(`    · ${f}`))
      } else {
        console.log(C.d('  no heal was needed — the index was already valid'))
      }
      console.log()
    }

    const v = mod.verifyIndexFile(file)
    const colour = v.state === 'ok' ? C.g : v.state === 'damaged' ? C.r : C.y
    console.log(`${colour(describe(v))}`)
    // TRDD-PNZNDW7K: a heal was printed by no verb but the repair that made it.
    const past = mod.lastHeal(file)
    if (past) console.log(C.d(`  ${past}`))
    if (v.state === 'damaged' && !repair) {
      console.log(C.d(`  repair with: ${run} index-verify --repair`))
    }
    console.log()
    const code = rank[v.state] ?? 2
    finish(code, code === 2 ? 'FAILED' : 'ANSWER')
  }
  break


  // ---- AT LINE N REPLACE X WITH Y, the USER-specified transaction (TRDD-D7KVF4HQ).
  //
  // The directive named all THREE tools — "the trddgrep, specgrep and prrdgrep ... must
  // use a editing procedure like AT LINE N REPLACE X WITH Y". `fix` above is not that
  // verb: it applies the doctor's mechanically-DERIVABLE repairs, so it decides for
  // itself what to write. This one writes exactly what the caller says and BLOCKS when
  // the caller's view of the line is stale.
  //
  // It goes through `lib/pillar/cli.ts`, the same core prrdgrep and specgrep use, rather
  // than a fourth implementation — the whole reason that core exists is that three tools
  // must not drift into three concurrency stories. `--at-line` is REQUIRED here and
  // optional there: a TRDD is a per-DOCUMENT pillar whose record has no declaration
  // line, and defaulting to line 1 would be a confident write to the wrong place.
  case 'edit': {
    const { TRDD_KIND } = await import('../lib/pillar/kinds.ts')
    const { runPillarEdit, palette } = await import('../lib/pillar/cli.ts')
    // `updated:` is BUMPED by default, like `set`/`append`/`check-box` (TRDD rule 7:
    // an edit that changes what a card asserts bumps it; TRDD-76GAIRQV). It used to be a
    // raw triple that never touched `updated:`, so a title or body rewritten through
    // `edit` left the board sorting the card as if nothing had changed. `--no-bump` opts
    // out for a mechanical repair. The bump is a DERIVED edit inside replaceAtLines' lock
    // (lib/trdd-store.ts::updatedBumpEdits), never a second write; an edit that targets
    // `updated:` itself keeps the caller's value and gets no extra bump.
    // parseEditFlags runs FIRST, over everything after the verb, so it alone owns the
    // repeating triple and a `--expect`/`--replace` VALUE can never be mistaken for the id
    // or for `--no-bump`; what it leaves is the id plus any switch (TRDD-WADR21A3).
    const { edits, rest: editRest } = parsedTrddEdit
    // Any other `--` token is refused by the shared parse. `rest` used to be DISCARDED, so
    // any token `parseEditFlags` did not recognise was silently dropped and the write
    // proceeded anyway. trddgrep's own help advertises `--dry-run` for the sibling `fix`
    // verb, so `trddgrep edit ID … --dry-run` performed a REAL locked write to a governance
    // document and exited 0 — measured. A mutating verb must never ignore a token it does
    // not understand (`edit` has no --dry-run).
    const ev = parseVerbArgs('edit', editRest, { positionals: ['<id>'] })
    // An identical triple must not report a write or bump the task timestamp (TRDD-DVHVCY7Z).
    const unchangedEditIndex = edits.findIndex(e => e.expect !== undefined && e.expect === e.replace)
    if (unchangedEditIndex !== -1) {
      console.error(`trddgrep: refusing a write that changes nothing — edit #${unchangedEditIndex + 1} has identical --expect and --replace`)
      finish(2, 'USAGE')
    }
    const [editId] = ev.positionals
    const { updatedBumpEdits, isoLocal, duplicateIdRefusal } = await import('../lib/trdd-store.ts')
    // TRDD-G2RJZ9T5: the guarded line replace looks the card up on its own (prrdgrep and specgrep share it), so the guard stands here.
    const twice = duplicateIdRefusal(designDir, editId, 'edit')
    if (twice) {
      console.error(`trddgrep: ${twice}`)
      finish(2, 'RULE')
    }
    const textBefore = textOf(editId)
    const deriveEdits = ev.switches.has('--no-bump') ? undefined : updatedBumpEdits(isoLocal().iso)
    // designDir IS the TRDD corpus root (TRDD_KIND.corpusSubdir is ''), so the lock key
    // this computes is byte-identical to the one lib/trdd-store.ts's write verbs take —
    // pinned by a test, because two keys for one document is exactly the failure this
    // card exists to prevent.
    await runPillarEdit(TRDD_KIND, designDir, editId, edits, palette(false), 'trddgrep', {
      deriveEdits,
      afterWrite: () => { if (textBefore !== undefined && textOf(editId) !== textBefore) askForDependencies(editId) },
    })
    break
  }

  // ---- CREATE. The verb that lets every card be written by this tool, never by hand (TRDD-I8UC56GZ).
  //
  // Every malformed card in this corpus was hand-written, and the failure is always the
  // same shape: a `cat > file <<EOF` writes a plausible card missing the two or three
  // fields no human remembers, and the linter's usual warning count is consistent with
  // their absence, so running it confirms nothing. A create verb writes them in the
  // first place.
  //
  // The MINTING, the mandate routing (authority >= floor ⇒ a self-approved mandate in
  // tasks/, below it ⇒ a proposal awaiting the approver) and the frontmatter-injection
  // guards are `lib/trdd-create.ts`, which the HTTP create route has used since
  // TRDD-40DYBI4T. Nothing of that is reimplemented here — this verb is the CLI surface
  // that library never had, which is why the tools looked like they had no create verb.
  case 'new': {
    const { createTrdd, readProjectId, TASK_TYPES } = await import('../lib/trdd-create.ts')
    const { candidateFrontmatter, validateTrddCandidate } = await import('../lib/pillar/trdd-candidate.ts')
    const { parseTrddFile } = await import('../lib/trdd-store.ts')

    let list = argv.slice(1)
    // ONE flag reader for the whole CLI (TRDD-5XA4KO31): `--title X` and `--title=X` are the same flag here
    // because they are read by the same `takeFlag`, and it stops at the end-of-options marker, so `--` makes the
    // rest positional and the stray-token refusal below names it.
    /** @param {string} name */
    const take = (name) => {
      // WHY: the verb table is what `new --help` is held against; an option read here and missing there would be taken but never named.
      const own = TRDD_VERBS.get('new')
      if (!own?.valued.includes(name)) throw new Error(`new reads ${name}, which its verb table does not list`)
      const [value, next] = takeFlag(list, name)
      if (value !== undefined) list = next
      return value
    }
    /** The switch twin of `take`. @param {string} name */
    const takeOwn = (name) => {
      if (!TRDD_VERBS.get('new')?.switches.includes(name)) throw new Error(`new reads ${name}, which its verb table does not list`)
      return takeSwitch(list, name)
    }
    const title = take('--title')
    const taskType = take('--task-type')
    const author = take('--author')
    const assignee = take('--assignee')
    const minApproval = take('--min-approval')
    const authority = take('--authority')
    const parent = take('--parent')
    const npt = take('--npt')
    const dependsOn = take('--depends-on')
    const phrases = take('--key-phrases')
    const derivedKind = take('--derived')
    const eht = take('--eht')
    const [given, bodyFile] = [take('--body'), take('--body-file')]
    if (given !== undefined && bodyFile !== undefined) {
      console.error('trddgrep: `new` takes --body or --body-file, not both')
      finish(2, 'USAGE')
    }
    const body = bodyFile === undefined ? textOrStdin(given) : textFrom(bodyFile)
    const acceptance = take("--acceptance")
    // TRDD-HTWXJ3HD (USER, 2026-11-28): --local mints a LOCAL-scope card (scope local, no project-id, name ending in
    // _localscope.md, gitignored by name) into THIS corpus. A switch, so it goes through takeSwitch (stops at the `--` marker).
    const localSwitch = takeOwn('--local')
    list = localSwitch[1]
    // TRDD-TJODVJQR (issue 50): creating a card at a later column is the same skip as a move over several columns.
    const reason = take('--reason')
    const skipSwitch = takeOwn('--allow-skip')
    list = skipSwitch[1]
    const allowSkip = skipSwitch[0]
    // An option of another verb is refused with the verbs that have it (TRDD-XHYXGIJK).
    const foreignOption = list.slice(0, optionsEnd(list)).find((t) => t.startsWith('--') && verbsWith(t, TRDD_VERBS).length > 0)
    if (foreignOption) refuseOption(foreignOption)
    // STRAY TOKENS ARE A REFUSAL, never a silent drop — the same contract `edit` carries.
    // A mutating verb that ignores a token performs a DIFFERENT write than the one asked
    // cspell:ignore titel (deliberate typo: the example is a mistyped flag)
    // for and reports success; `--titel "…"` would otherwise mint a card called
    // "untitled" and exit 0.
    if (list.length > 0) {
      console.error(
        `trddgrep: unrecognised argument(s) on \`new\`: ${list.join(' ')} — see \`${run} help\``,
      )
      finish(2, 'USAGE')
    }
    if (!title) {
      console.error(`trddgrep: \`new\` needs --title (and --task-type); see \`${run} help\``)
      finish(2, 'USAGE')
    }
    if (!taskType) {
      console.error('trddgrep: `new` needs --task-type (feature|bugfix|refactor|docs|infra|security|artifact|spike|audit)')
      finish(2, 'USAGE')
    }
    if (!TASK_TYPES.has(taskType)) correctFrom('trddgrep', OPTIONS, [valueOf('--task-type', taskType, [...TASK_TYPES])])
    await refuseUnknownColumn([])
    // `blocked` is never asked for (3P-FLD-203): `--depends-on` decides it, and --column says where the TRDD returns.
    if (columnVal === 'blocked') {
      console.error(
        'trddgrep: refusing to create — blocked is not a column to ask for: a TRDD is blocked while something it depends on is ' +
          'not completed. Name that with --depends-on "TRDD-<id>" and the TRDD is created blocked',
      )
      finish(2, 'RULE')
    }
    // TRDD-TJODVJQR: the entry columns. An audit card enters at live_auditing (the shipped column table).
    const skips = columnVal !== undefined && !['proposal', 'planned', 'backburner'].includes(columnVal) &&
      !(columnVal === 'live_auditing' && taskType === 'audit')
    if (skips && !(allowSkip && reason?.trim())) {
      console.error(
        `trddgrep: refusing to create — column ${columnVal} skips the entry columns. Create the card without --column ` +
          'and move it, or pass --allow-skip with --reason <why>',
      )
      finish(2, 'RULE')
    }
    // The reason is written into the card, so a line break in it could add headings or ticked boxes.
    if (reason !== undefined && /[\r\n]/.test(reason)) {
      console.error('trddgrep: refusing to create — --reason must be one line')
      finish(2, 'USAGE')
    }
    if (!skips && (allowSkip || reason !== undefined)) {
      console.error('trddgrep: refusing to create — --allow-skip and --reason apply only with a --column past the entry columns')
      finish(2, 'USAGE')
    }
    // AUTHORITY DEFAULTS TO `none`, deliberately. It decides whether the card is born a
    // self-approved MANDATE or a proposal awaiting an approver, so a permissive default
    // would let any caller mint a manager-floor mandate by omitting a flag. `none` can
    // only ever route a card to the MORE gated of the two zones.
    /** @param {string | undefined} v */
    const splitIds = (v) => (v ?? '').split(',').map((x) => x.trim()).filter(Boolean)
    // WHO IS WRITING: explicit --author, else `main-agent@<project-id>`, else refuse
    // (the corpus declares no project-id). Never `process.env.USER` — the OS login leaks the account.
    const { resolveCliIdentity, mainAgentProjectMismatch } = await import('../lib/trdd-identity.ts')
    const { corpusProjectNames } = await import('../lib/pillar/prrd-init.ts')
    const pid = readProjectId(designDir)
    const projectId = 'id' in pid ? pid.id : null
    const who = resolveCliIdentity({ explicit: author, flag: '--author', projectId, fallbackProjectIds: corpusProjectNames(designDir) })
    if (!who.ok) {
      console.error(`trddgrep: refusing to create — ${who.error}`)
      finish(2, 'AUTHOR')
    }
    // --assignee is not resolved (it names someone else), so it gets the same project check
    // here; createTrdd checks only its grammar. The check lives at the CLI rather than in
    // createTrdd because the API's author is always `<name>#<uuid>` or `user`, never main-agent.
    const assigneeMismatch = assignee ? mainAgentProjectMismatch(assignee, projectId, corpusProjectNames(designDir)) : null
    if (assigneeMismatch) {
      console.error(`trddgrep: refusing to create — --assignee ${assigneeMismatch}`)
      finish(2, 'AUTHOR')
    }
    let result
    try {
      const cardBody = acceptance === undefined
        ? body
        : (await import("../lib/trdd-body.ts")).bodyWithAcceptanceChecklist(body, acceptance, DESIGN_DIVIDER)
      const { withDependencyLock } = await import('../lib/trdd-store.ts')
      result = await withDependencyLock(designDir, () => createTrdd(designDir, {
        title,
        taskType,
        column: columnVal,
        minApproval: minApproval ?? 'none',
        authorAuthority: authority ?? 'none',
        author: who.identity,
        ...(assignee ? { assignee } : {}),
        ...(parent ? { parent } : {}),
        ...(derivedKind ? { derivedKind: /** @type {'npt' | 'eht'} */ (derivedKind) } : {}),
        npt: splitIds(npt),
        dependsOn: splitIds(dependsOn),
        keyPhrases: splitIds(phrases),
        eht: splitIds(eht),
        ...(cardBody ? { body: cardBody } : {}),
        ...(localSwitch[0] ? { local: true } : {}),
      }))
    } catch (err) {
      console.error(`trddgrep: refusing to create — ${/** @type {Error} */ (err)?.message ?? err}`)
      finish(2, classOfError(err, 'USAGE'))
    }

    // The override is recorded on the card, so a skipped column is never silent. Only for a card that really landed past
    // the entry columns (a proposal keeps `column: proposal`). Written before the gate below, so the gate judges it too.
    if (skips && !['proposal', 'planned', 'backburner'].includes(result.column)) {
      try {
        const { appendApprovalLog, reasonTail, isoLocal } = await import('../lib/trdd-store.ts')
        const { atomicWriteSync } = await import('../lib/pillar/edit.ts')
        const line = `- ${isoLocal().iso} — created in column ${result.column} by ${who.identity}, skipping the entry columns.${reasonTail(/** @type {string} */ (reason))}`
        atomicWriteSync(result.file, appendApprovalLog(fs.readFileSync(result.file, 'utf-8'), line))
      } catch (err) {
        fs.unlinkSync(result.file)
        console.error(`trddgrep: refusing to create — the override could not be recorded: ${/** @type {Error} */ (err)?.message ?? err}`)
        finish(2, 'FAILED')
      }
    }
    // POST-WRITE GATE. The card was written by a function that means to write it
    // correctly; this asks the SHARED predicate — the same one `trddgrep edit` is gated
    // on — whether it did. A card that would not pass is DELETED rather than left for a
    // human to find: nothing else references it yet, so the abort is clean, and a
    // half-valid governance document that exists is worse than one that does not.
    const written = fs.readFileSync(result.file, 'utf-8')
    const violations = validateTrddCandidate(candidateFrontmatter(written.split('\n')), result.zone)
    // The store's own parser is the second oracle: a file the predicate likes but the
    // corpus reader cannot parse is invisible to every board query, which is the one
    // failure a frontmatter check cannot see.
    if (!parseTrddFile(result.file, result.zone)) {
      violations.push('the TRDD store cannot parse the file just written — it would be invisible to every board query')
    }
    if (violations.length) {
      fs.unlinkSync(result.file)
      console.error(`trddgrep: refusing to leave an invalid TRDD — created and REMOVED ${result.file}:`)
      for (const v of violations) console.error(`  • ${v}`)
      finish(2, 'RULE')
    }

    // A derived TRDD that its parent does not list is lost to the parent, which could then be completed without it (3P-FLD-607). The two
    // are written together: when the parent cannot take it, the new one is not left behind.
    if (derivedKind) {
      const { listDerived, isoLocal } = await import('../lib/trdd-store.ts')
      /** @type {import('../lib/trdd-store.ts').TrddResult} */
      let res
      try {
        res = await listDerived(designDir, /** @type {string} */ (parent), result.id, /** @type {'npt' | 'eht'} */ (derivedKind), isoLocal().iso)
      } catch (err) {
        res = { ok: false, status: 500, error: /** @type {Error} */ (err)?.message ?? String(err) }
      }
      if (!res.ok) {
        fs.unlinkSync(result.file)
        console.error(`trddgrep: refusing to create — its parent could not list it: ${res.error}`)
        finish(2, classOfResult(res))
      }
      console.log(`${res.id} lists it in derived-trdds and ${derivedKind}`)
      printDependencyMoves(res)
    }

    console.log(C.g(`created ${C.b(result.id)}  ${path.relative(process.cwd(), result.file)}`))
    console.log(C.d(`  zone=${result.zone}  column=${result.column}`))
    // TRDD-8D9ZYZX9: the card was minted without `project-id:`. stderr, not stdout,
    // and AFTER the success lines — the mint succeeded, so a caller piping stdout
    // still gets a clean id, and this never turns into an exit code.
    if (result.warning) console.error(C.y(`trddgrep: ${result.warning}`))
    // TRDD-HTWXJ3HD: a LOCAL-named card is gitignored, so `git add` on it would fail; say so instead of suggesting it.
    const { isLocalScopeName } = await import('../lib/pillar/kinds.ts')
    console.log(
      isLocalScopeName(result.file)
        ? C.d('  LOCAL scope: gitignored by name (**/design/**/*_localscope.md), not for git add')
        : C.y(`  git add ${path.relative(process.cwd(), result.file)} && git commit`),
    )
    process.exit(0)
  }
  break

  // ---- SET one frontmatter field. The verb that removes the LINE NUMBER from a field edit.
  //
  // `edit --at-line N --expect … --replace …` makes a line number stand in for the field
  // you meant. Its staleness guard covers a MOVED line and cannot cover an ABSENT one:
  // the card hand-authored earlier today was patched twice with a regex anchored on a
  // `created-by:` line it did not have, both inserts failed SILENTLY, and the card then
  // claimed a state it did not carry. A setter that INSERTS a missing field cannot
  // produce that shape.
  case 'set': {
    const tokens = argv.slice(1)
    const beforeMarker = tokens.slice(0, optionsEnd(tokens))
    // TRDD-043ZEJRF (issue 76): `--unset` takes a field away, so it takes no value.
    const unsetting = beforeMarker.includes('--unset')
    const st = parseVerbArgs('set', tokens, { positionals: unsetting ? ['<id>', '<field>'] : ['<id>', '<field>', '<value>'], strictFlags: false })
    const [setId, field, value] = st.positionals
    const noBump = st.switches.has('--no-bump')
    if (unsetting) {
      if (Object.keys(st.values).length > 0) {
        console.error(`trddgrep: refusing the set — ${Object.keys(st.values).join(' and ')} do not go with --unset`)
        finish(2, 'USAGE')
      }
      const { unsetTrddField, isoLocal } = await import('../lib/trdd-store.ts')
      const gone = await unsetTrddField(designDir, setId, field, { iso: isoLocal().iso, bump: !noBump })
      if (!gone.ok) {
        console.error(`trddgrep: ${gone.error}`)
        finish(gone.status === 404 ? 1 : 2, classOfResult(gone))
      }
      console.log(C.g(`${C.b(gone.id)}  ${field}: removed`))
      console.log(C.d(`  ${path.relative(process.cwd(), gone.filePath)}`))
      process.exit(0)
    }
    // A value that looks like an option is a mistyped option far more often than a value: `--unsett` was stored as one.
    if (value.startsWith('--') && beforeMarker.includes(value)) {
      console.error(`trddgrep: refusing the set — ${JSON.stringify(value)} begins with two hyphens, like an option, and \`set\` has no such option. If it is meant as the value, put -- before it: \`${run} set <id> <field> -- <value>\``)
      finish(2, 'USAGE')
    }
    // TRDD-9WAVSETD: to ask for less approval than the TRDD does takes an order of the user. It is claimed here, not proven, and logged.
    // TRDD-3QXDD87D: the same two options lower a false mandate; there the approver is any identity, and the store refuses all but a lowering.
    const { '--approver': orderedBy, '--reason': order } = st.values
    const mandate = field === 'mandated-by'
    if (orderedBy !== undefined || order !== undefined) {
      const wrong =
        field !== 'min-approval-requirement' && !mandate ? '--approver and --reason apply to `set` only with min-approval-requirement or mandated-by'
        : orderedBy === undefined || !order?.trim() ? (mandate ? '--approver <who> and --reason <why> go together' : '--approver user and --reason <what the user said> go together')
        : /[\r\n]/.test(order) ? '--reason must be one line'
        : null
      if (wrong) {
        console.error(`trddgrep: refusing the set — ${wrong}`)
        finish(2, 'USAGE')
      }
      if (mandate) {
        const { lowerMandate, isoLocal } = await import('../lib/trdd-store.ts')
        const { resolveCliIdentity } = await import('../lib/trdd-identity.ts')
        const { corpusProjectNames } = await import('../lib/pillar/prrd-init.ts')
        const { readProjectId } = await import('../lib/trdd-create.ts')
        const pid = readProjectId(designDir)
        const who = resolveCliIdentity({ explicit: orderedBy, flag: '--approver', projectId: 'id' in pid ? pid.id : null, fallbackProjectIds: corpusProjectNames(designDir) })
        if (!who.ok) {
          console.error(`trddgrep: refusing the set — ${who.error}`)
          finish(2, 'AUTHOR')
        }
        const lowered = await lowerMandate(designDir, setId, value, { approver: who.identity, reason: /** @type {string} */ (order), iso: isoLocal().iso })
        if (!lowered.ok) {
          console.error(`trddgrep: ${lowered.error}`)
          finish(lowered.status === 404 ? 1 : 2, classOfResult(lowered))
        }
        console.log(C.g(`${C.b(lowered.id)}  ${field}: ${value}`))
        console.log(C.d(`  ${path.relative(process.cwd(), lowered.filePath)}  (logged in the Approval log)`))
        if (lowered.cleanupWarning) console.log(C.y(`  ${lowered.cleanupWarning}`))
        process.exit(0)
      }
      if (orderedBy !== 'user') {
        console.error(`trddgrep: refusing the set — lowering min-approval-requirement takes an order of the user: --approver user, not ${JSON.stringify(orderedBy)}`)
        finish(2, 'RULE')
      }
    }
    // Identity fields (ai-maestro#168) take the identity grammar on every NEW write: before
    // this, `set <id> assignee agent` wrote a free string into the field that confers owner
    // rights. Only the value being written is checked — legacy values already on cards stay
    // readable. An empty value (clearing the field) is not an identity and is let through.
    if (['created-by', 'current-owner', 'assignee', 'approval-judge'].includes(field) && value !== '') {
      const { parseTrddIdentity, TRDD_IDENTITY_FORMS } = await import('../lib/trdd-vocabulary.ts')
      const { mainAgentProjectMismatch } = await import('../lib/trdd-identity.ts')
      const { readProjectId } = await import('../lib/trdd-create.ts')
      if (!parseTrddIdentity(value)) {
        console.error(`trddgrep: refusing to set ${field} — ${JSON.stringify(value)} is not an identity — use ${TRDD_IDENTITY_FORMS}`)
        finish(2, 'AUTHOR')
      }
      const pid = readProjectId(designDir)
      const { corpusProjectNames } = await import('../lib/pillar/prrd-init.ts')
      const mismatch = mainAgentProjectMismatch(value, 'id' in pid ? pid.id : null, corpusProjectNames(designDir))
      if (mismatch) {
        console.error(`trddgrep: refusing to set ${field} — ${mismatch}`)
        finish(2, 'AUTHOR')
      }
    }
    const { setTrddField, isoLocal } = await import('../lib/trdd-store.ts')
    const res = await setTrddField(designDir, setId, field, value, { iso: isoLocal().iso, bump: !noBump, userOrder: order })
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`)
      finish(res.status === 404 ? 1 : 2, classOfResult(res))
    }
    console.log(C.g(`${C.b(res.id)}  ${field}: ${res.value ?? value}`))
    console.log(C.d(`  ${path.relative(process.cwd(), res.filePath)}${noBump ? '  (mechanical — updated: untouched)' : ''}`))
    // TRDD-FVGJ5Q3D: a title change on a tracked card renames it with `git mv`, which STAGES
    // the rename in the caller's index. Unannounced, that staged rename was swept into an
    // unrelated commit (b07f5e2), so it is printed every time — plain, uncoloured, one
    // greppable line, with paths relative to the git toplevel (computed by the store).
    if (res.stagedRename) console.log(`staged rename: ${res.stagedRename.from} -> ${res.stagedRename.to}`)
    printDependencyMoves(res)
    process.exit(0)
  }
  break

  // ---- APPEND to a named `## ` section, and TICK an acceptance box by ORDINAL.
  //
  // Both replace a LINE NUMBER with the address the caller actually means. `append`
  // replaces `edit --at-line N --expect <an existing line> --replace <that line + the new
  // text>`, which this session performed four times; `check-box` replaces hunting for the
  // line a `- [ ]` sits on. The line-number route is CAS-guarded and safe — what it is
  // not is honest about what is being addressed.
  case 'append': {
    const ap = parseVerbArgs('append', argv.slice(1), { positionals: ['<id>', '<heading>', '<line>'], strictFlags: false })
    const [aId, heading] = ap.positionals
    const text = textOrStdin(ap.positionals[2])
    const aNoBump = ap.switches.has('--no-bump')
    // #167: an unmatched heading used to silently CREATE a new `## <heading>` section at
    // EOF — even on a frozen terminal card — which is how a typo'd or stale heading (e.g.
    // addressing `## ⏵ STATE — READ THIS FIRST ON RESUME` by its old plain name) produced a
    // duplicate section instead of an error. Default is now refuse; `--create` opts in.
    const aCreate = ap.switches.has('--create')
    const { appendTrddSection, isoLocal } = await import('../lib/trdd-store.ts')
    const res = await appendTrddSection(designDir, aId, heading, text, { iso: isoLocal().iso, bump: !aNoBump, create: aCreate })
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`)
      finish(res.status === 404 ? 1 : 2, classOfResult(res))
    }
    // The confirmation names which of the two happened — a caller addressing the STATE
    // alias, or any other heading, needs to know whether it hit an existing section or just
    // minted one, since the latter is the exact silent-duplicate shape #167 reports.
    const marker = heading.startsWith('## ') ? heading : `## ${heading}`
    console.log(C.g(`${C.b(res.id)}  ${res.created ? 'created' : 'appended to existing'} ${marker}`))
    console.log(C.d(`  ${path.relative(process.cwd(), res.filePath)}`))
    // The Approval log records what happened; it does not change the task.
    if (!/^##\s+approval log/i.test(marker)) askForDependencies(res.id)
    process.exit(0)
  }
  break

  case 'check-box': {
    const cb = parseVerbArgs('check-box', argv.slice(1), { positionals: ['<id>', '<box number>'], strictFlags: false })
    const [bId, bOrdinal] = cb.positionals
    const ordinal = Number(bOrdinal)
    if (!Number.isInteger(ordinal) || ordinal < 1) {
      console.error(`trddgrep: \`check-box\` needs an id and a 1-based box number — \`${run} check-box <id> 3 [--uncheck]\``)
      finish(2, 'USAGE')
    }
    const uncheck = cb.switches.has('--uncheck')
    const bNoBump = cb.switches.has('--no-bump')
    const { checkTrddBox, isoLocal } = await import('../lib/trdd-store.ts')
    const res = await checkTrddBox(designDir, bId, ordinal, { iso: isoLocal().iso, check: !uncheck, bump: !bNoBump })
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`)
      finish(res.status === 404 && /TRDD not found/.test(res.error ?? '') ? 1 : 2, classOfResult(res))
    }
    console.log(C.g(`${C.b(res.id)}  box ${ordinal} → [${uncheck ? ' ' : 'x'}]`))
    console.log(C.d(`  ${path.relative(process.cwd(), res.filePath)}`))
    process.exit(0)
  }
  break

  // ---- MOVE. The column edit AND the zone `git mv`, as ONE operation.
  //
  // A transition is two hand steps today — edit `column:`, then `git mv` between
  // design/proposals|tasks|archived — and doing one without the other is how a
  // card ends terminal in the OPEN zone, which makes the open count a lie. This session
  // shipped exactly that defect once, and its own linter caught it. (`refused` is a
  // column value only — moving TO or FROM it never `git mv`s, owner ruling 2026-09-24.)
  //
  // The four transitions are ALREADY implemented, with the git mv, the rollback and the
  // lock, in `lib/trdd-store.ts` — they were reachable only through the HTTP API. This
  // verb is a dispatcher over them, keyed on `expectedZone` so the CLI and the linter
  // cannot disagree about where a column belongs. It writes no transition logic of its own.
  case 'move': {
    const mv = parseVerbArgs('move', argv.slice(1), { positionals: ['<id>', '<column>'] })
    const [mvId, targetColumn] = mv.positionals
    const approver = mv.values['--approver']
    const reason = mv.values['--reason']
    const supersededBy = mv.values['--superseded-by']
    // TRDD-TP2D0KV5: the column the caller read. The store compares it under the lock of the TRDD.
    const expectColumn = mv.values['--expect-column']
    const clearBlocker = mv.switches.has('--clear-blocker')
    const allowSkip = mv.switches.has('--allow-skip')
    const noStage = mv.switches.has('--no-stage')

    const { findTrdd, isoLocal, promoteTrdd, refuseTrdd, advanceColumn, archiveTrdd, unparsedCardRefusal, columnChanged, duplicateIdRefusal } =
      await import('../lib/trdd-store.ts')
    const { VALID_COLUMNS, expectedZone } = await import('../lib/trdd-vocabulary.ts')

    const card = findTrdd(designDir, mvId)
    if (!card) {
      console.error(`trddgrep: no TRDD ${JSON.stringify(mvId)} under ${designDir}`)
      finish(1, 'NOT-FOUND')
    }
    // TRDD-G2RJZ9T5: before the gates below, which judge the header of whichever file was found first.
    const twice = duplicateIdRefusal(designDir, card.id, 'move')
    if (twice) {
      console.error(`trddgrep: ${twice}`)
      finish(2, 'RULE')
    }
    // Parse-error guard (see unparsedCardRefusal): the header-driven gates below (expectedZone, identity
    // routing) read `card.frontmatter`, which is {} for a card whose header does not parse. Refused here, before
    // the identity step, so the caller gets the real cause instead of an identity question about a bogus route.
    const unparsedMove = unparsedCardRefusal(card, 'move')
    if (unparsedMove) {
      console.error(`trddgrep: ${unparsedMove}`)
      finish(2, 'RULE')
    }
    if (!VALID_COLUMNS.includes(targetColumn)) {
      correctFrom('trddgrep', OPTIONS, [{ index: process.argv.slice(2).indexOf(targetColumn), words: VALID_COLUMNS }])
      console.error(`trddgrep: ${JSON.stringify(targetColumn)} is not a ratified column — one of: ${VALID_COLUMNS.join(' ')}`)
      finish(2, 'USAGE')
    }
    // A misspelled expected column would read as STALE for ever (TRDD-TP2D0KV5).
    if (expectColumn !== undefined && !VALID_COLUMNS.includes(expectColumn)) {
      console.error(`trddgrep: --expect-column ${JSON.stringify(expectColumn)} is not a ratified column — one of: ${VALID_COLUMNS.join(' ')}`)
      finish(2, 'USAGE')
    }
    // TRDD-F5O7QBYD: only the superseded column records superseded-by, so any other move would drop the value and exit 0.
    if (supersededBy !== undefined && targetColumn !== 'superseded') {
      console.error(`trddgrep: --superseded-by applies only to a move to superseded, not to ${targetColumn}`)
      finish(2, 'USAGE')
    }
    // The refusals below judge this unlocked read, so none of them may answer for a stale expectation. The store compares
    // again under the lock of the TRDD, which is what settles a race (TRDD-TP2D0KV5).
    const stale = columnChanged(card, expectColumn)
    if (stale && !stale.ok) {
      console.error(`STALE trddgrep: ${stale.error}`)
      finish(2, 'STALE')
    }
    const { iso } = isoLocal()
    // WHO DECIDES — the same identity order as `new`, resolved only for the
    // transitions that RECORD an approver. Never `process.env.USER`.
    const { resolveCliIdentity } = await import('../lib/trdd-identity.ts')
    const { corpusProjectNames } = await import('../lib/pillar/prrd-init.ts')
    const { readProjectId } = await import('../lib/trdd-create.ts')
    const identityOrDie = () => {
      const pid = readProjectId(designDir)
      const r = resolveCliIdentity({ explicit: approver, flag: '--approver', projectId: 'id' in pid ? pid.id : null, fallbackProjectIds: corpusProjectNames(designDir) })
      if (!r.ok) {
        console.error(`trddgrep: refusing to move — ${r.error}`)
        finish(2, 'AUTHOR')
      }
      return r.identity
    }
    const recordsApprover = expectedZone(targetColumn, card.frontmatter ?? {}) === 'archived'
      || targetColumn === 'refused' || (targetColumn === 'planned' && card.zone === 'proposals')
    // An in-place advance records an approver only when one is given — and a given one must
    // still be an identity, never a free string on the card.
    const who = recordsApprover ? identityOrDie() : approver === undefined ? undefined : identityOrDie()
    // THE APPROVAL RECORD, WHEN AN APPROVER WAS NAMED (ai-maestro#181).
    //
    // `who` CANNOT answer "was an approver named?", because `identityOrDie()` DEFAULTS to
    // `main-agent@<project-id>` when the flag is absent — so a move with
    // no `--approver` still has an identity. The distinction the store needs is the
    // PRESENCE OF THE FLAG, and only the CLI knows that: `approver !== undefined`.
    //
    // So the CLI passes the approver to the store ONLY when the flag was actually
    // given, and passes `undefined` otherwise. The store's rule is then unambiguous:
    // an approver argument means "this ruling happened"; its absence means "nobody
    // named a judge, so no approval record is written".
    //
    // WHY NOT LET THE STORE DECIDE. A store that inferred the record from the
    // destination column would stamp an approval nobody gave — on every plain
    // `move <id> complete` — and the field would then assert a ruling that never
    // happened. The gate is the FLAG, per the card's own risk note.
    const namedApprover = approver === undefined ? undefined : who
    // `expectedZone` is the arbiter, not a table local to this file. `null` means the
    // column implies no zone constraint (a `complete` card with release-via publish
    // still has stages ahead of it), which is an in-place advance.
    const want = expectedZone(targetColumn, card.frontmatter ?? {}) ?? 'tasks'
    // Reject this flag on in-place, refusal and promotion routes before any mutation.
    if (noStage && want !== 'archived') {
      console.error('trddgrep: --no-stage applies only to moves into archived/')
      finish(2, 'USAGE')
    }
    let res
    if (want === 'archived') {
      res = await archiveTrdd(designDir, card.id, { approver: /** @type {string} */ (who), state: /** @type {import('../lib/trdd-store.ts').ArchiveState} */ (targetColumn), reason, supersededBy, iso, clearBlocker, allowSkip, expectColumn, worktreeOnly: noStage ? 'move' : undefined, approval: namedApprover ? { judge: namedApprover } : undefined })
    } else if (targetColumn === 'refused') {
      // `refused` is a column, not a zone (owner ruling 2026-09-24) — the card stays
      // in proposals/, so this is never a folder move.
      res = await refuseTrdd(designDir, card.id, { approver: /** @type {string} */ (who), reason, iso, expectColumn })
    } else if (targetColumn === 'proposal') {
      // `want` is 'proposals' for BOTH 'proposal' and 'refused' targets now that
      // `refused` shares the same zone — so this branch is reached only by an actual
      // `proposal` target, and it must distinguish RE-PROPOSING a card already in
      // proposals/ (an in-zone column edit — e.g. refused → proposal) from
      // UN-APPROVING one that already left proposals/ for tasks/ or archived/, which
      // no store verb performs and inventing one here would be a write with no
      // approval record.
      if (card.zone !== 'proposals') {
        console.error(`trddgrep: moving a card BACK to column 'proposal' is not a supported transition — a card that left proposals/ was approved, and un-approving it is a governance decision, not a move`)
        finish(2, 'RULE')
      }
      res = await advanceColumn(designDir, card.id, targetColumn, { iso, note: reason, approver: who, clearBlocker, allowSkip, expectColumn, approval: namedApprover ? { judge: namedApprover } : undefined })
    } else if (card.zone === 'proposals') {
      // proposals/ → tasks/ IS the approval event, and `promoteTrdd` is the verb that
      // writes the approval record for it. It lands on `planned` by definition, so a
      // request for any other column is two transitions; asking for them separately
      // keeps the approval honest instead of burying it inside an advance.
      // TRDD-MY723WF9: "approve it first" is wrong advice for a refused card, which is proposed again before anything else.
      if (card.column === 'refused' && targetColumn !== 'planned') {
        const { refusedApprovalRefusal } = await import('../lib/trdd-store.ts')
        console.error(`trddgrep: ${refusedApprovalRefusal(card.id)}`)
        finish(2, 'RULE')
      }
      if (targetColumn !== 'planned') {
        console.error(`trddgrep: ${card.id} is a proposal — approve it first with \`${run} move ${card.id} planned\`, then advance it to ${targetColumn}`)
        finish(2, 'RULE')
      }
      res = await promoteTrdd(designDir, card.id, { approver: /** @type {string} */ (who), rationale: reason, iso, expectColumn })
    } else {
      res = await advanceColumn(designDir, card.id, targetColumn, { iso, note: reason, approver: who, clearBlocker, allowSkip, expectColumn, approval: namedApprover ? { judge: namedApprover } : undefined })
    }

    if (!res.ok) {
      // STALE leads the line, as the edit verb and the top-level handler print it: a retry loop keys on the word.
      console.error(`${classOfResult(res) === 'STALE' ? 'STALE ' : ''}trddgrep: ${res.error}`)
      finish(res.status === 404 ? 1 : 2, classOfResult(res))
    }
    const moved = res.from && res.to && res.from !== res.to
    console.log(C.g(`${C.b(res.id)} → column ${res.column}${moved ? `  (design/${res.from}/ → design/${res.to}/)` : ''}`))
    console.log(C.d(`  ${path.relative(process.cwd(), res.filePath)}`))
    // TRDD-HTWXJ3HD: only a `git mv` stages anything; a LOCAL (gitignored) card moved by plain rename has nothing to commit.
    if (moved && res.tracked) console.log(C.y('  the rename is STAGED — commit it with the content in one commit'))
    printDependencyMoves(res)
    if (res.cleanupWarning) console.error(`trddgrep: ${res.cleanupWarning}`)
    if (noStage) console.log(C.d("  Git index unchanged. Review both paths before staging by name."))
    process.exit(0)
  }
  break

  // ---- ARCHIVE. A dedicated verb for the terminal move `move` already performs when the
  // target column is a finished one (TRDD-4NISAY49), kept separate because the act it
  // performs is IRREVERSIBLE (TRDD-MQE5D28T D8 — an archived card can never be un-archived).
  //
  // It no longer reuses `decideTrddVerb` (TRDD-TJ5EON8O) and no longer resolves a harness
  // identity (TRDD-F541RZWA): the CLI reads no state outside the corpus, so the writer is the
  // `--approver` value or `main-agent@<project-id>`, exactly as for `move`.
  //
  // Target may be an id OR a file path (a worker handed a path by its own tooling should
  // not have to reverse-engineer the id first). A path is realpath-resolved and MUST
  // land inside proposals/, tasks/ or archived/ of the resolved corpus — never used to
  // reach outside it.
  case 'archive': {
    const ar = parseVerbArgs('archive', argv.slice(1), { positionals: ['<TRDD-ID | file path>'] })
    const [target] = ar.positionals
    const clearBlocker = ar.switches.has('--clear-blocker')
    const allowSkip = ar.switches.has('--allow-skip')
    const noStage = ar.switches.has('--no-stage')
    const approver = ar.values['--approver']
    const asState = ar.values['--as']
    const reason = ar.values['--reason']
    const supersededBy = ar.values['--superseded-by']

    const { TRDD_ZONES, trddIdFromFilename } = await import('../lib/pillar/kinds.ts')
    const { isoLocal, archiveTrdd, findTrdd, unparsedCardRefusal, duplicateIdRefusal } = await import('../lib/trdd-store.ts')

    // Resolve the target to an id. A path must exist, realpath inside the corpus, and
    // land in one of the three TRDD zones — never used to escape the corpus root.
    let id
    const asPath = path.resolve(process.cwd(), target)
    if (fs.existsSync(asPath) && fs.statSync(asPath).isFile()) {
      let resolved
      try {
        resolved = fs.realpathSync.native(asPath)
      } catch {
        console.error(`trddgrep: could not resolve path '${target}'`)
        finish(2, 'FAILED')
      }
      const corpusReal = fs.realpathSync.native(designDir)
      const rel = path.relative(corpusReal, resolved)
      const zoneDir = rel.split(path.sep)[0]
      if (rel.startsWith('..') || path.isAbsolute(rel) || !/** @type {readonly string[]} */ (TRDD_ZONES).includes(zoneDir)) {
        console.error(`trddgrep: '${target}' is not inside ${designDir}/{${TRDD_ZONES.join(',')}} — refusing to archive a path outside the corpus`)
        finish(2, 'USAGE')
      }
      const fromName = trddIdFromFilename(path.basename(resolved))
      if (!fromName) {
        console.error(`trddgrep: '${target}' is not a TRDD file`)
        finish(2, 'USAGE')
      }
      id = fromName
    } else {
      id = target
    }

    // Archiving is irreversible, so never silently pick one of two files (the store refuses too; here before the identity step).
    const twice = duplicateIdRefusal(designDir, id, 'archive')
    if (twice) {
      console.error(`trddgrep: ${twice}`)
      finish(2, 'RULE')
    }
    if (!findTrdd(designDir, id)) {
      console.error(`trddgrep: no TRDD ${JSON.stringify(target)} under ${designDir}`)
      finish(1, 'NOT-FOUND')
    }

    // Parse-error guard (see unparsedCardRefusal), BEFORE the identity step: archiving is irreversible, and a
    // card whose header does not parse reads as an empty header to every gate below.
    const unparsedArchive = unparsedCardRefusal(findTrdd(designDir, id), 'archive')
    if (unparsedArchive) {
      console.error(`trddgrep: ${unparsedArchive}`)
      finish(2, 'RULE')
    }
    const { iso } = isoLocal()
    const { resolveCliIdentity } = await import('../lib/trdd-identity.ts')
    const { corpusProjectNames } = await import('../lib/pillar/prrd-init.ts')
    const { readProjectId } = await import('../lib/trdd-create.ts')
    const { ARCHIVABLE_STATES } = await import('../lib/trdd-archivable-states.ts')

    // The same DATA invariant the API route enforces (trdd-authz.ts's own
    // `rejectUnarchivableState`, reimplemented here because that one returns a
    // `NextResponse`): an ABSENT --as means archive AS-IS, keeping the card's column
    // (TRDD-MQE5D28T D2) — the way a `failed` card is archived. A given value must be
    // one of the three finished states; `failed` is never a --as target.
    const asStateNorm = asState === undefined ? undefined : asState.toLowerCase()
    if (asStateNorm !== undefined && !ARCHIVABLE_STATES.has(asStateNorm)) {
      console.error(`trddgrep: --as must be one of ${[...ARCHIVABLE_STATES].join(' | ')} (got '${asState}'). To archive a failed card, omit --as — it is archived as-is, keeping 'failed' (definitive).`)
      finish(2, 'USAGE')
    }

    // As in `move` (TRDD-F5O7QBYD): only the superseded column records superseded-by, any other state would drop it and exit 0.
    if (supersededBy !== undefined && asStateNorm !== 'superseded') {
      console.error('trddgrep: --superseded-by applies only to archive --as superseded')
      finish(2, 'USAGE')
    }

    const pid = readProjectId(designDir)
    const who = resolveCliIdentity({ explicit: approver, flag: '--approver', projectId: 'id' in pid ? pid.id : null, fallbackProjectIds: corpusProjectNames(designDir) })
    if (!who.ok) {
      console.error(`trddgrep: refusing to archive — ${who.error}`)
      finish(2, 'AUTHOR')
    }
    // TRDD-F541RZWA: the writer is the --approver value, else main-agent@<project-id>. The CLI authenticates
    // nobody and reads no state outside the corpus; a self-declared identity is recorded as given.
    //
    // archiveTrdd takes its own locks, the dependency lock before that of the card. A card lock taken here first turned that order round,
    // so this verb and a `move` could each have waited for the other (TRDD-YFM05I67).
    const outcome = await archiveTrdd(designDir, id, { approver: who.identity, state: /** @type {import('../lib/trdd-store.ts').ArchiveState | undefined} */ (asStateNorm), reason, supersededBy, iso, clearBlocker, allowSkip, worktreeOnly: noStage ? 'archive' : undefined })

    if (!outcome.ok) {
      console.error(`trddgrep: ${outcome.error}`)
      finish(outcome.status === 404 ? 1 : 2, classOfResult(outcome))
    }
    console.log(C.g(`${C.b(outcome.id)}  archived (design/${outcome.from}/ → design/${outcome.to}/)  column: ${outcome.column}`))
    console.log(C.d(`  ${path.relative(process.cwd(), outcome.filePath)}`))
    if (outcome.cleanupWarning) console.error(`trddgrep: ${outcome.cleanupWarning}`)
    if (noStage) console.log(C.d("  Git index unchanged. Review both paths before staging by name."))
    process.exit(0)
  }
  break

  // ---- which corpus am I, and why. The corpus is resolved from the flag, the cwd walk-up
  // or the git root; this verb makes that answer inspectable. Read-only by construction:
  // nothing is created and no state of any other product is read.
  case 'env': {
    console.log(`corpus=${designDir}`)
    console.log(`corpus_rule=${found.rule}`)
    if (ofGroup !== null) console.log(`group_refused=${ofGroup}`)
    // PREDICTS the index decision, never performs it: resolveIndex in 'predict' mode writes no index, no .gitignore, no folder.
    const { resolveIndex } = await import('../lib/pillar/index-decision.ts')
    const predicted = resolveIndex(designDir, 'predict')
    console.log(predicted.kind === 'index' ? `index=${predicted.file}${predicted.note ? ` ${predicted.note}` : ''}` : `index=none ${predicted.reason}`)
    const { readRegistry, registryPath, registrySummary } = await import('../lib/pillar/registry.ts')
    const reg = await readRegistry()
    if (reg.ok) {
      const s = registrySummary(reg.corpora)
      console.log(`registry=${registryPath()} ${s.total} corpora (${s.missing} missing)`)
    } else {
      console.log(`registry=${registryPath()} unreadable (${reg.error})`)
    }
    // The PRRD state, then the writer `new` would record without --author. Same calls as `case 'new'`
    // (readProjectId, then resolveCliIdentity with no explicit flag). env only prints them: nothing is written.
    const { resolveCliIdentity } = await import('../lib/trdd-identity.ts')
    const { corpusProjectNames } = await import('../lib/pillar/prrd-init.ts')
    const { readProjectId } = await import('../lib/trdd-create.ts')
    const envPid = readProjectId(designDir)
    const envProjectId = 'id' in envPid ? envPid.id : null
    console.log('id' in envPid ? `prrd_project_id=${envPid.id}` : `prrd_project_id=none (${envPid.why})`)
    let envCorpus = true
    // assertDesignDir throws when the folder is no TRDD corpus, where new refuses; env must not name a writer then.
    try { assertDesignDir(designDir) } catch { envCorpus = false }
    const newWho = resolveCliIdentity({ flag: '--author', projectId: envProjectId, fallbackProjectIds: corpusProjectNames(designDir) })
    console.log(!envCorpus ? 'new_author=none (no TRDD corpus here, new would refuse)' : newWho.ok ? `new_author=${newWho.identity} (from ${envProjectId ? 'PRRD project-id' : 'project folder name'})` : 'new_author=none (pass --author)')
    for (const line of runningCopyLines('trddgrep')) console.log(line)
    process.exit(0)
  }
  break

  case 'help':
  case '--help':
  case '-h':
    // The <pattern> lines name the -- refusal and its regex workaround (TRDD-YTMZIMXM): the search refuses a word
    // starting with -- (TRDD-D70AP7A0), and a caller reading only this banner had no way to learn that or the way round it.
    // They split the -- words in two because measurement did: the globally-stripped flags (--porcelain, --limit, …) act
    // as flags on a search, so "every -- word is refused" was false for them (TRDD-YTMZIMXM review, lead L2).
    console.log(`
${C.b('trddgrep')} — query, CREATE, MOVE AND validate the TRDD corpus (offline; no server)

  ${C.y('This tool is the supported way to read and write TRDD cards.')} ${C.d('Every write to a TRDD goes through it:')}
  ${C.d('  new · move · edit · fix. Hand edits (an editor, sed, a heredoc, a redirection) are')}
  ${C.d('  forbidden — they bypass the lock, the staleness guard and the field gate, and every')}
  ${C.d('  malformed card in this corpus was hand-written. If a verb you need is MISSING, FILE')}
  ${C.d('  that as a TRDD; do not work around it. The sibling tools are prrdgrep and specgrep.')}
  ${C.d('  kanbangrep lists and exports the TRDDs of this project or, with --all, of every project.')}

  ${C.c(`${run}`)}                  the board
  ${C.c(`${run} next`)}             what is workable RIGHT NOW, ranked by what it frees
  ${C.d('  … --porcelain: one TAB row per card, same order and --limit as the text: path (absolute) ·')}
  ${C.d('    id · column · zone · unblocks · title (whole, last); no header, no colour, a cap on stderr')}
  ${C.c(`${run} why <id>`)}         the transitive blocker chain, down to the ROOT CAUSE
  ${C.c(`${run} unblocks <id>`)}    what finishing this would free
  ${C.c(`${run} roots`)}            every root blocker — the critical path of the board
  ${C.c(`${run} show <id>`)}        the card + its STATE block
  ${C.c(`${run} cat <id>`)}         the whole file, byte for byte; every other file with that id is named on stderr
  ${C.c(`${run} --key-phrase P[,Q]`)}   the TRDDs filed under exactly that key phrase, never under one that shares a word
  ${C.c(`${run} <pattern>`)}        ranked search over title, labels, id, body
  ${C.d('  … several words are matched as ONE phrase, in order, joined by a single space')}
  ${C.d(`    (the same join prrdgrep and specgrep use): ${run} a b = ${run} "a b"`)}
  ${C.d('  … a word starting with -- is never searched: a global flag (--porcelain, --limit,')}
  ${C.d('    --column, --design-body, --no-index, …) is taken as that flag, and any other is')}
  ${C.d('    refused (exit 2): an option of another verb with the verbs that have it (--strict), the')}
  ${C.d('    rest as an unknown option. --min-severity and --rule are refused the same way; to')}
  ${C.d(`    search for one, write its first dash as a class: ${run} "[-]-no-bump"`)}
  ${C.d('  … a card whose frontmatter does not parse (bad YAML, a non-mapping top level, a')}
  ${C.d('    language fence such as ---js) has no readable row: board, next, search, show, why,')}
  ${C.d('    unblocks, roots and --porcelain OMIT it from stdout, print every other row, name each')}
  ${C.d('    omitted card on stderr (file + parse error, one line each) and exit 3 — a partial')}
  ${C.d('    answer, never 0, and 3 outranks a search miss (1). lint and validate report it as')}
  ${C.d('    UNPARSEABLE instead (exit 1). Repair its frontmatter by hand; lint names the parse error')}

  ${C.c(`${run} lint [<id>] [--strict] [--limit N] [--porcelain]`)}  every finding, grouped by rule (errors first)
  ${C.d('  … with an id: only the findings of that card, or naming it (a cross-card rule); an unknown id exits 2;')}
  ${C.d('    corpus-level findings (no card) are not shown, counted on stderr, and never set the exit')}
  ${C.d('  … BLOCKER-FIELD-RETIRED: blocker-probe, blocker-holds-if and blocker-probe-canary are gone. A blocker is something')}
  ${C.d('    this card depends on being completed, named in depends-on: TRDD-id, project:TRDD-id or project. Never a pattern')}
  ${C.c(`${run} validate`)}         the WRITE GATE — TAB rows: SEV⇥CODE⇥id⇥path⇥msg
  ${C.d('  … add --strict to either to fail on warnings too (exit 1)')}
  ${C.d('  … --min-severity warn|error and --rule CODE[,CODE…] narrow what is SHOWN; exit')}
  ${C.d('    reflects the shown set, so a filter matching nothing exits 0')}

  ${C.c('-h, --help')}                behind a verb: the usage of that verb, and nothing else happens (behind -- it is a word)
  ${C.c('--error-class')}             on any verb: a refusal ends with one more line on stderr, error-class: <CLASS>
  ${C.d(`    CLASS is ${ERROR_CLASSES.join(', ')}. The same with THREEP_ERROR_CLASS=1.`)}
  ${C.d('    No match and findings (exit 1) are answers and print no class.')}
  ${C.c('--porcelain')}               machine-readable show, search and the bare board: one record per
  ${C.d('    line, TAB-separated, in this order (additive-only contract): path (absolute)')}
  ${C.d('    · id · column · zone · title (last — a rogue tab in it cannot shift fields).')}
  ${C.d('    why, unblocks and roots print prose and refuse the flag (exit 2).')}
  ${C.d('    No prose on stdout; a capped search says so on stderr. Exit codes: 0 match · 1 none ·')}
  ${C.d(`    2 could-not-run · 3 partial answer (a card was omitted, see below). Bare ${run} --porcelain lists EVERY card,`)}
  ${C.d('    every zone, sorted by zone then path, uncapped unless --limit is given.')}
  ${C.d(`    next --porcelain adds unblocks before the title (6 fields) and is capped by --limit; see ${run} next.`)}
  ${C.c(`${run} show <id> --json`)}  the whole card as ONE JSON object, frozen keys: id, path, column,
  ${C.d('    zone, title, frontmatter (untyped: scalars are strings, quotes decoded; sequences arrays; mappings')}
  ${C.d('    objects; comments dropped; a bare key: is null, ~ and null are the strings "~" and "null"),')}
  ${C.d('    blocked-by, npt, eht, implementation-commits, state (or null)')}
  ${C.c(`${run} --version`)}        prints 3-pillars-tasks-management <version> (prrdgrep, specgrep too);
  ${C.d('    --version must be the only argument, or have --design-dir DIR beside it (trddgrep only): with any other it is an unknown option (exit 2)')}
  ${C.c(`${run} fix`)}              write the mechanically-derivable repairs (--dry-run first)

  ${C.c(`${run} new --title T --task-type X`)}   mint a card with EVERY mandatory field
  ${C.d('  --author W --assignee W --column C --min-approval ROLE --authority ROLE')}
  ${C.d('  --parent ID --derived npt|eht --key-phrases P,Q --depends-on TRDD-A,PROJECT --npt A,B --eht A,B --body TEXT --local')}
  ${C.d('  --body - takes the text from stdin and --body-file FILE from a file, so that no shell changes it.')}
  ${C.d('  A --column past proposal, planned, backburner (live_auditing for an audit card) needs --allow-skip and --reason TEXT.')}
  ${C.d("  --acceptance CHECKLIST adds unchecked Markdown items, one per line, under ## Acceptance.")}
  ${C.d('  --local mints a LOCAL-scope card: scope local, no project-id, name ending in _localscope.md, and the git')}
  ${C.d('  root .gitignore gets **/design/**/*_localscope.md first (the mint is refused, nothing written, if git still would not ignore it).')}
  ${C.d('  The ZONE is decided by AUTHORITY vs the floor, never by a flag: at or above it the')}
  ${C.d('  card is a self-approved MANDATE in tasks/, below it a proposal awaiting the approver.')}
  ${C.d('  --authority defaults to none — the only default that can never over-grant. ROLE is one of')}
  ${C.d('  none | orchestrator | chief-of-staff | manager | user | maestro (the same ladder --min-approval reads).')}
  ${C.d('  main-agent@X holds no title and takes none only. The author user may name any title, an author name#id every title but user.')}
  ${C.d('  With no PRRD project-id, `main-agent@X` must name the project folder (normalized).')}
  ${C.d('  --author is optional: without it the card records main-agent@<PRRD project-id>, or main-agent@<project folder name> when the PRRD has none.')}
  ${C.d('  Without --author, new is refused (exit 2, nothing written) only when neither gives a usable name. `env` prints which one applies.')}
  ${C.c(`${run} new --title T --task-type bugfix --author main-agent@<project-id>`)}

  ${C.c(`${run} set <id> <field> <value>`)}   one frontmatter field, no line numbers
  ${C.d('  --no-bump   a MECHANICAL repair — leaves `updated:` alone so the board order holds.')}
  ${C.d('  Inserts the field when absent, so the silent no-op a regex patch produces cannot')}
  ${C.d('  happen. Refuses `column` — that is half a transition; use move.')}
  ${C.d('  --unset      takes a field away, with its whole value. A field that every TRDD has, a record of a decision and a')}
  ${C.d('  list of links stay. A value that begins with two hyphens is taken only behind the marker: set <id> <field> -- <value>.')}
  ${C.d('  Filling and raising min-approval-requirement is free. Lowering it takes an order of the user:')}
  ${C.d('  --approver user --reason "<what the user said>". That is a claim the tool cannot check; it goes into the Approval log.')}
  ${C.d('  A false mandated-by is lowered, never raised, with: set <id> mandated-by <lower title> --approver <who> --reason <why>.')}
  ${C.d('  It writes that field and one Approval log line; an archived card is refused. Who and why are claims the tool cannot check.')}
  ${C.d("  In a git repo, a tracked card's title change renames the file with git mv, which")}
  ${C.d('  stages the rename; commit it by naming both paths, or unstage it with git restore')}
  ${C.d('  --staged. An untracked card is renamed without staging.')}

  ${C.c(`${run} append <id> <heading> <line>`)}   add a line to the END of a named section
  ${C.d('  The line - stands for the text from stdin, still one line.')}
  ${C.d('  [--create] [--no-bump]. Refuses an unmatched heading by default (exit 2, file')}
  ${C.d('  untouched) — it will NOT invent a `## <heading>` for you; pass --create to add a')}
  ${C.d('  new section (refused on a terminal-column card, except `## Approval log`, which is')}
  ${C.d('  append-only and exempt until the TRDD is archived). `STATE` (any case, with or without `## `) is a built-in')}
  ${C.d('  alias for the `## ⏵ STATE — ...` block, matched by heading, not by exact text —')}
  ${C.d('  it never matches `## STATE-notes` or similar.')}
  ${C.c(`${run} check-box <id> <n>`)}   tick the Nth acceptance box  [--uncheck] [--no-bump]
  ${C.d('  Both address what you MEAN — a section, a box ordinal — instead of a line number.')}
  ${C.d('  check-box counts exactly what the terminal gate counts, fenced code excluded, and')}
  ${C.d('  refuses a tick that changes nothing rather than reporting a no-op as success.')}
  ${C.d('  An obsolete box is not ticked: edit its line to `- [~] ~~<text>~~ <reason>`. The gate counts it as closed.')}

  ${C.c(`${run} move <id> <column>`)}   the column edit AND the zone git-mv, as ONE operation
  ${C.d('  --approver W --reason TEXT --superseded-by ID --clear-blocker --allow-skip')}
  ${C.d('  --expect-column C: move only if the TRDD still stands in column C, compared under its lock. Elsewhere it is')}
  ${C.d('  refused with class STALE, exit 2, and nothing is written. Use it when another session may move the same TRDD.')}
  ${C.d('  A move that skips a column is REFUSED and names it: the order is backburner, approval, design,')}
  ${C.d('  design_ai_review, design_human_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review,')}
  ${C.d('  human_review, complete, then what release-via names. A column that does not apply to the card is not asked')}
  ${C.d('  for. Going back is always allowed. --allow-skip with --reason TEXT skips all the same, and the log says so.')}
  ${C.d('  --approver is needed by a move that RECORDS an approver: into archived/, to `refused`, or a')}
  ${C.d('  proposal to `planned`. Without the flag such a move takes the identity main-agent@<project-id>,')}
  ${C.d('  and is REFUSED when the corpus declares no PRRD project-id. A project')}
  ${C.d('  main session passes `--approver main-agent@<project-id>`. Any other move needs no approver.')}
  ${C.d('  With no PRRD project-id, `main-agent@X` must name the project folder (normalized),')}
  ${C.d('  and a move that records an approver defaults to it.')}
  ${C.d('  Doing one half without the other is how a card ends terminal in the OPEN zone, which')}
  ${C.d('  makes the open count a lie. The target zone comes from the same table the linter')}
  ${C.d('  reads, so the two cannot disagree. Archiving as complete/published/live requires a')}
  ${C.d('  finished acceptance checklist; a proposal must be approved (→ planned) before it advances.')}
  ${C.d('  Leaving `blocked` also owns `blocked-by`: it clears when every blocker is terminal,')}
  ${C.d('  else the move is REFUSED (409) naming the ids still open — pass --clear-blocker to force it.')}
  ${C.d('  A card ALREADY in archived/ is refused outright — definitive history, un-archiveable')}
  ${C.d('  (TRDD-MQE5D28T D8). Record that a newer card replaces it with `supersedes: [id]` on')}
  ${C.d('  the replacement, never by rewriting the archived card.')}
  ${C.d("  --no-stage applies to archive and moves into archived/; it leaves the Git index unchanged.")}
  ${C.d("  For a tracked card, review both paths before staging with git add -- <old-path> <new-path>.")}

  ${C.c(`${run} edit <id> --at-line N --expect X --replace Y`)}   [--no-bump]
  ${C.d('  Pass the entire text of line N as X, excluding the line ending; replace it with Y.')}
  ${C.d('  If X does not match the whole line under the document lock, no edit is made (STALE, exit 2).')}
  ${C.d('  In a CRLF file the CR belongs to the line ending: leave it out of X and Y and the line keeps it.')}
  ${C.d('  --at-line is REQUIRED: a TRDD record spans the whole document, so there is no line')}
  ${C.d('  to default to. Repeat the triple for a batch; a batch is ALL-OR-NOTHING.')}
  ${C.d("  A batch accepts at most one edit per line. Re-read before editing the same line again.")}
  ${C.d('  An empty --replace is refused (a failed $(...) yields one); to delete the matched text')}
  ${C.d("  on purpose, put --allow-empty-replace after THAT edit's --replace (before the next edit")}
  ${C.d('  opens). It takes no value.')}
  ${C.d('  A BLANK line has no text to match, so --expect cannot name it; --expect-blank names')}
  ${C.d('  that comparand instead (the line must carry NO CONTENT) and DELETES the line, leaving')}
  ${C.d('  the document shorter rather than leaving an empty line behind. It takes no value,')}
  ${C.d("  follows THAT edit's --at-line, and needs --replace '' before --allow-empty-replace.")}
  ${C.d(`    ${run} edit <id> --at-line N --expect-blank --replace '' --allow-empty-replace`)}
  ${C.d('  `updated:` is BUMPED by default, in the same locked write (TRDD rule 7), like set/append/check-box.')}
  ${C.d('  --no-bump   a MECHANICAL repair — leaves `updated:` alone.')}
  ${C.d('  An edit that targets the `updated:` line itself writes YOUR value, with no extra bump.')}
  ${C.d('  A card with no `updated:` field is refused unless you pass --no-bump.')}

  ${C.c(`${run} env`)}              which corpus this is, how it was found, and where its index lives

  ${C.c(`${run} index-verify`)}     the FULL index check (integrity_check) for this corpus
  ${C.d('  --repair   rebuild it if damaged — the only path that CAN, it holds the corpus')}
  ${C.d('  --repair --take-over-foreign   also delete and rebuild an index built by ANOTHER binary (different DDL).')}
  ${C.d('             HAZARD: other processes with the index open can corrupt the rebuilt index (a connection held on the')}
  ${C.d('             old index can unlink the rebuilt index -wal and -shm by path when it closes). Stop every other process that has this index open, then run the command again.')}
  ${C.d('  --all      the index files of this corpus, the USER corpus and every non-missing registry corpus, detect-only')}
  ${C.d('  --prune    deletes registry entries whose corpus is gone (and any of a temp root or a scratch *_dev folder), and clears a mark whose corpus returned')}

  ${C.d('Exit: 0 clean · 1 findings · 2 THE CHECK COULD NOT RUN. 2 outranks 1 — grep\'s own')}
  ${C.d(`precedence. So never write \`${run} validate || …\`: that collapses "found`)}
  ${C.d('findings" into "could not run", the exact conflation the third code prevents.')}

  ${C.d('--limit N    rows per list before board/roots/next stop AND SAY SO (default 20;')}
  ${C.d('             0 = no limit, which reproduces the un-capped output exactly). The')}
  ${C.d('             search caps its rows the same way (default 25; 0 = no limit), with a note of what it dropped.')}
  ${C.d('             lint: caps the entries shown per rule (default 6; 0 = all of them).')}
  ${C.d('             lint --porcelain: one TAB row per finding, as validate prints, uncapped.')}
  ${C.d('--column C   the board, next and a search: only the TRDDs of column C (a heading of the board still shows its true size)')}

  ${C.d('--design-body / --no-design-body   which HALF of the body show and the search read.')}
  ${C.d('             A card\'s design lives in the SAME file, after the exact divider line')}
  ${C.d('             ' + DESIGN_DIVIDER + ' (3P-TRDD-13). --design-body reads only what')}
  ${C.d('             follows it, --no-design-body only what precedes it; neither together.')}
  ${C.d('             A card with NO divider has no design body: it is SKIPPED entirely under')}
  ${C.d('             --design-body (show exits 1), and is all original body under the other.')}
  ${C.d('             Neither flag = the whole body, unchanged. Other verbs read no prose and')}
  ${C.d('             REFUSE these (exit 2) rather than ignore them; help prints the help.')}

  ${C.d('--no-index   answer the graph from the corpus WALK, not the SQLite index.')}
  ${C.d('             The index serves why/unblocks/roots/board/next; search is walk-only')}
  ${C.d('             by design, and `show` re-reads its one file for freshness.')}

Repair of the mechanically-derivable findings: ${C.c(FIX_USAGE)}
`)
    break

  default: {
    // Ranked search. Title and labels outrank the body: a word in the title is what the
    // card IS; a word in the body may be an aside.
    // THE WHOLE SEARCH, not its first word (TRDD-D70AP7A0). This used to compile `cmd` alone, so
    // `trddgrep zzzz probe` searched /zzzz/i and dropped "probe" without a word — the answer to a
    // question nobody asked. The words are joined with ONE space into one phrase, the same
    // `positional.join(' ')` the shared core uses for prrdgrep/specgrep (lib/pillar/cli.ts), so the
    // unquoted and the quoted spelling ask the same question. Flag VALUES never get here (takeFlag
    // strips them above), and a stray `--` switch is refused below rather than searched or dropped.
    // `cmd` stays the first word unconditionally: the switch above already dispatched on it, so a
    // verb name never reaches this case, and the pattern can never be empty (which matches all).
    // A `--` SWITCH SEARCH DOES NOT OWN is refused, never dropped (TRDD-D70AP7A0, review of a2a0007). Every switch
    // search honours (--porcelain, --no-index, --limit, --column, the body scope, --design-dir, ...) is stripped from
    // argv above, so what reaches here is a KNOWN_FLAGS switch of ANOTHER verb (--strict, --dry-run, --all, ...).
    // It used to be filtered out of the phrase without a word: `alpha --strict beta` answered as if --strict were
    // never typed, and `--strict alpha` searched /--strict alpha/i. Same exit as prrdgrep's refusal; an option of other verbs names them
    // (lib/pillar/cli.ts), so the three tools answer one mistake one way. `cmd` is checked too: it is argv[0].
    // Only what comes BEFORE the end marker can be a flag; a post-marker token is a search word, even one spelled
    // `--foo` (TRDD-5XA4KO31), and the marker itself is never part of the phrase.
    const strayFlag = argvOptions.find((t) => t.startsWith('--'))
    if (strayFlag) refuseOption(strayFlag)
    const pattern = [...argv.slice(0, optionsEnd(argv)), ...argv.slice(optionsEnd(argv) + 1)].join(' ')
    // An invalid regex is the CALLER's pattern at fault, so it is named as that (TRDD-D70AP7A0, review of a2a0007).
    // It already exited 2 through the uncaughtException handler, but as a bare "Invalid regular expression", which
    // reads like an internal fault; this says which input to fix, on one line, exit 2, never a stack trace.
    let rx, rxAll
    try {
      rx = new RegExp(pattern, 'i')
      rxAll = new RegExp(pattern, 'gi')
    } catch (err) {
      console.error(`trddgrep: could not run — invalid search pattern: ${/** @type {Error} */ (err)?.message ?? err}`)
      finish(2, 'USAGE')
    }
    // The ONE command that must read every body — so it is the one that must keep
    // none. Each body is scored and dropped in the same iteration; what survives is
    // the count of matches, never the prose that produced it. Streaming here also
    // means an unmatched corpus costs no more memory than a matched one.
    const hits = []
    for (const [c, fullBody] of walkCards(designDir, vanished)) {
      // A card whose frontmatter does not parse has no title, labels or column to score or print (S12): omitted from
      // stdout, named on stderr, and the search exits 3. Every such card, since any of them might have matched.
      if (c.parseError) {
        omit(c)
        continue
      }
      if (!inColumn(c)) continue
      // The scoped half, computed and dropped in the same iteration as the body it came
      // from — the streaming property this loop's comment above is about.
      const body = bodySlice(fullBody)
      // `null` = this card has no design body, so under `--design-body` it contributes
      // NOTHING — not even a title hit. Scoring its title here would put a card carrying
      // no design at all into the answer to a question about design.
      if (body === null) continue
      let score = 0
      if (rx.test(c.id)) score += 10
      if (rx.test(c.title)) score += 5
      if (rx.test(c.labels)) score += 3
      // An exact key phrase is what the TRDD was filed under, so it outranks every mention (3P-FLD-300).
      if (c.keyPhrases.includes(pattern)) score += 20
      // rxAll is reused: match() with a /g regex resets lastIndex, so sharing it across cards is safe.
      const bodyHits = (body.match(rxAll) ?? []).length
      score += Math.min(bodyHits, 3)
      if (score > 0) hits.push({ c, score, bodyHits })
    }
    reportVanished()
    // Sorted AFTER the walk, over the same sequence the walk produced, so ranking is
    // unchanged by the streaming — the comparator sees an identically-ordered input.
    hits.sort((a, b) => b.score - a.score || (a.c.zone === 'tasks' ? -1 : 1))
    if (hits.length === 0) {
      await refuseUnknownColumn([])
      // EXIT 1, not 0. `show`/`need()` here already exit 1 on an unknown id, and the
      // shared core returns 1 for this identical answer (measured: `specgrep zzz` → 1,
      // `trddgrep zzz` → 0). Exiting 0 told any script keyed on the trichotomy that the
      // search had MATCHED, which is the collapse in the direction that lies to a caller.
      // A MULTI-WORD miss says why (TRDD-D70AP7A0, review of a2a0007): since the words became ONE phrase, a
      // caller who typed `retry backoff` meaning "both words somewhere" gets a miss the old first-word search
      // would have answered. Keyed on whitespace IN THE PATTERN, not on the argv count, so the quoted and the
      // unquoted spelling still print byte-identical output; a one-word miss gets no hint, it has no phrase.
      const phraseHint = /\s/.test(pattern) ? 'the words are matched as ONE phrase; try fewer words, or a regex such as a.*b\n' : ''
      // Under --porcelain a miss prints NOTHING on stdout (TRDD-YTMZIMXM): stdout is the machine surface, one record
      // per hit, so zero hits is zero lines. The prose miss line (colour codes and the phrase hint included) used to
      // land there and read as a record to a consumer. Exit 1 stays the miss signal in both modes.
      if (!porcelain) console.log(C.d(`\nno TRDD matches /${pattern}/i${columnVal === undefined ? '' : ` in column ${columnVal}`}\n${phraseHint}`))
      // 3 outranks 1 (S12): an unreadable card may be the very match, so "none" would be a claim this walk cannot make.
      if (omitted.size) exitPartial()
      finish(1, 'ANSWER')
    }
    printHits(hits, `/${pattern}/i${columnVal === undefined ? '' : ` in column ${columnVal}`}`)
  }
}

// TRDD-7UVVT1Q8 S12 — a read verb that OMITTED a card because its frontmatter does not parse exits 3 (PARTIAL ANSWER),
// after printing every readable row: one stderr line per omitted card. Reached only by the verbs whose switch case ends
// in `break` (board, --porcelain, next, show, why, unblocks, roots, and a search with hits); every other verb exits
// inside its own case, so this never changes lint, validate or a write verb.
if (omitted.size) exitPartial()
