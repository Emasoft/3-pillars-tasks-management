#!/usr/bin/env node
/**
 * kanbangrep: the TRDDs of one project or of all, by column, in the format asked for (TRDD-0L8OPJFX). It only reads. The TRDD files are the
 * kanban; what this prints is a picture of them, taken at the moment of the call.
 */
import path from 'node:path'
import process from 'node:process'
import { parseArgs } from 'node:util'

const { makeStdioPipeSafe } = await import('../lib/pillar/stdio.ts')
makeStdioPipeSafe('kanbangrep')
const ending = await import('../lib/pillar/finish.ts')
/** @type {typeof ending.finish} */
const finish = ending.finish
const { askForErrorClass, classedError, classOfError, ERROR_CLASSES } = ending
const { FORMATS, readKanban, write, writeCounts } = await import('../lib/pillar/kanban-export.ts')
const { TRDD_ZONES, assertDesignDir } = await import('../lib/trdd-store.ts')
const { VALID_COLUMNS } = await import('../lib/trdd-vocabulary.ts')
const { findDesignRoot } = await import('../lib/pillar/design-root.ts')
const { groupRefusal } = await import('../lib/pillar/group-folders.ts')
const { inScratchDevFolder, readRegistry, registryPath } = await import('../lib/pillar/registry.ts')
const { toolCommand } = await import('../lib/pillar/self-name.ts')
const { correctFrom, valueOf } = await import('../lib/pillar/correction.ts')
const { versionLine } = await import('../lib/pillar/plugin-version.ts')

const run = toolCommand('kanbangrep')
const HELP = `${run} - the TRDDs of one project or of all, by column (it only reads)

  The TRDD files are the kanban. This prints a picture of them, taken at the moment of the call; it keeps nothing.

  ${run}                          the project of this folder
  ${run} --all                    every project that the tools have seen on this machine,
                           without scratch copies in a *_dev folder of a Git work tree
  ${run} --design-dir DIR         this design folder; may be given several times
  ${run} [...] PATTERN            only the TRDDs with a match in their id, title, labels or text, as trddgrep searches:
                                   a regular expression, upper and lower case alike, several words as one phrase

  --column C[,D]     only these columns
  --zone Z[,Y]       only these folders: ${TRDD_ZONES.join(', ')}
  --project NAME     only this project (with --all)
  --assignee WHO     only the TRDDs of this assignee
  --format F         ${FORMATS.join(', ')}
  --counts           how many TRDDs each column holds: count, column, project (TAB rows, or --format json)
  --error-class      a refusal ends with error-class: <CLASS> on stderr (${ERROR_CLASSES.join(', ')})
  --version

  json, ndjson, xml and tsv hold every field; tsv has a first line with their names. A TRDD whose header cannot be read is in the
  output, with the reason, whatever filter is given, and the exit code is 3, as for a folder or a file that could not be read.
  Exit codes: 0 ok, 1 no TRDD matches, 2 could not run, 3 partial answer. To change a TRDD use trddgrep.
`

/** @param {string} message */
const refuse = (message) => {
  console.error(`kanbangrep: ${message} - see \`${run} help\``)
  finish(2, 'USAGE')
}

askForErrorClass(process.argv.includes('--error-class'))
const string = /** @type {const} */ ({ type: 'string' })
const boolean = /** @type {const} */ ({ type: 'boolean' })
const options = /** @type {const} */ ({
  all: boolean, 'design-dir': { type: 'string', multiple: true }, column: string, zone: string, project: string, assignee: string, format: string,
  counts: boolean, 'error-class': boolean, help: { type: 'boolean', short: 'h' }, version: boolean,
})
const OPTIONS = Object.keys(options).map((name) => `--${name}`)
correctFrom('kanbangrep', OPTIONS)
/** @type {{ all?: boolean, 'design-dir'?: string[], column?: string, zone?: string, project?: string, assignee?: string, format?: string, counts?: boolean, help?: boolean, version?: boolean }} */
let given = {}
/** @type {string[]} */
let words = []
try {
  const parsed = parseArgs({ allowPositionals: true, options })
  given = parsed.values
  words = parsed.positionals
} catch (err) {
  refuse(/** @type {Error} */ (err).message.split('\n')[0])
}

if (given.version) {
  console.log(versionLine())
  process.exit(0)
}
if (given.help || (words.length === 1 && words[0] === 'help')) {
  console.log(HELP)
  process.exit(0)
}
/** @type {RegExp | undefined} */
let pattern
try {
  if (words.length) pattern = new RegExp(words.join(' '), 'i')
} catch (err) {
  refuse(`invalid search pattern: ${/** @type {Error} */ (err).message}`)
}

const format = given.format ?? 'text'
/** @param {string | undefined} value @param {readonly string[]} legal @param {string} flag */
const listOf = (value, legal, flag) => {
  if (value === undefined) return undefined
  const names = value.split(',').map((s) => s.trim())
  const bad = names.find((name) => !legal.includes(name))
  if (bad !== undefined) {
    correctFrom('kanbangrep', OPTIONS, [valueOf(flag, value, legal, bad)])
    refuse(`${flag} takes ${legal.join(', ')}, not ${JSON.stringify(bad)}`)
  }
  return names
}
const [picked] = listOf(format, FORMATS, '--format') ?? []
if (format.includes(',')) refuse('--format takes one format')
const filter = { columns: listOf(given.column, VALID_COLUMNS, '--column'), zones: listOf(given.zone, TRDD_ZONES, '--zone'), project: given.project, assignee: given.assignee, pattern }
if (given.all && given['design-dir']) refuse('--all and --design-dir exclude each other')
if (given.counts && !['text', 'tsv', 'json'].includes(format)) refuse('--counts prints text, tsv or json')

try {
  /** @type {string[]} */
  let folders
  if (given.all) {
    const registry = await readRegistry()
    if (!registry.ok) throw new Error(`cannot read ${registryPath()}: ${registry.error}`)
    // Not the scratch copies that older versions registered: each of their cards would stand here twice (TRDD-16S4BFQT).
    const listed = Object.values(registry.corpora).map((entry) => entry.path)
    folders = listed.filter((dir) => !inScratchDevFolder(dir))
    if (folders.length < listed.length) console.error(`kanbangrep: ${listed.length - folders.length} scratch copies in a *_dev folder left out; trddgrep index-verify --prune drops them from the list`)
  } else {
    folders = (given['design-dir'] ?? [findDesignRoot().designDir]).map((dir) => path.resolve(dir))
    for (const dir of folders) {
      const ofGroup = groupRefusal(dir)
      if (ofGroup !== null) throw classedError('RULE', ofGroup)
      assertDesignDir(dir)
    }
  }
  const kanban = readKanban(folders, filter)
  // A folder that is registered and gone is no news of today: the registry never forgets one. One that is there and cannot be read is.
  const broken = kanban.unread.filter((u) => u.reason !== 'the folder is gone')
  for (const { path: dir, reason } of broken) console.error(`kanbangrep: not read: ${dir}: ${reason}`)
  if (kanban.unread.length > broken.length) console.error(`kanbangrep: ${kanban.unread.length - broken.length} registered folder(s) are gone; json and xml name them`)
  const damaged = kanban.cards.filter((card) => card.damaged)
  for (const card of damaged) console.error(`kanbangrep: ${card.id} cannot be read: ${card.path}: ${card.damaged}`)
  const output = given.counts ? writeCounts(kanban, format === 'json') : write(kanban, /** @type {import('../lib/pillar/kanban-export.ts').Format} */ (picked))
  if (output) console.log(output)
  if (damaged.length || broken.length) finish(3, 'PARTIAL')
  if (kanban.cards.length === 0) {
    // An empty registry reads like an empty board unless it is named (TRDD-OKISKPC7).
    console.error(given.all && folders.length === 0
      ? 'kanbangrep: no project is known yet: trddgrep puts one on the list the first time it runs there, but never one in a temporary folder'
      : 'kanbangrep: no TRDD matches')
    finish(1, 'ANSWER')
  }
} catch (err) {
  console.error(`kanbangrep: could not run - ${/** @type {Error} */ (err)?.message ?? err}`)
  finish(2, classOfError(err))
}
