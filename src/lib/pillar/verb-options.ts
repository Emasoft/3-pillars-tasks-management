/**
 * What each verb of trddgrep, prrdgrep and specgrep takes, and whether a command line asks for help (TRDD-YTMZIMXM).
 *
 * The parsers read these lists and a test holds every usage line against them, so that an option cannot be taken and
 * not named, or named and not taken.
 */

export interface VerbOptions {
  /** Options without a value that the parse of the verb reads. */
  readonly switches: readonly string[]
  /** Options with a value that the parse of the verb reads. */
  readonly valued: readonly string[]
  /** Options that trddgrep takes off the line before it knows the verb, and that mean something on this verb. */
  readonly global: readonly string[]
}

export interface PillarVerb extends VerbOptions {
  /** The forms of the verb, each without the name of the tool in front. */
  readonly usage: readonly string[]
}

const takesThese = (switches: readonly string[] = [], valued: readonly string[] = [], global: readonly string[] = []): VerbOptions =>
  ({ switches, valued, global })

const FINDINGS = ['--min-severity', '--rule']
/** The options of the --at-line triples, which parseEditFlags of cli.ts reads for all three tools. */
export const EDIT_SWITCHES: readonly string[] = ['--expect-blank', '--allow-empty-replace']
export const EDIT_VALUED: readonly string[] = ['--at-line', '--expect', '--replace']

/** The order is the order in which a refusal names the verbs that have an option. */
export const TRDD_VERBS: ReadonlyMap<string, VerbOptions> = new Map([
  ['lint', takesThese(['--strict'], [], [...FINDINGS, '--limit', '--porcelain'])],
  ['validate', takesThese(['--strict'], [], [...FINDINGS, '--porcelain'])],
  ['doctor', takesThese(['--strict'], [], [...FINDINGS, '--limit', '--porcelain'])],
  ['show', takesThese([], [], ['--porcelain', '--json', '--design-body', '--no-design-body'])],
  ['next', takesThese([], [], ['--porcelain', '--limit', '--column'])],
  ['board', takesThese([], [], ['--porcelain', '--limit', '--column'])],
  ['roots', takesThese([], [], ['--limit'])],
  ['why', takesThese()],
  ['unblocks', takesThese()],
  ['cat', takesThese()],
  ['env', takesThese()],
  ['index-verify', takesThese(['--all', '--repair', '--take-over-foreign', '--prune'])],
  ['fix', takesThese(['--dry-run'], [], ['--path'])],
  ['edit', takesThese(['--no-bump', ...EDIT_SWITCHES], EDIT_VALUED)],
  ['new', takesThese(
    ['--local', '--allow-skip'],
    ['--title', '--task-type', '--author', '--assignee', '--min-approval', '--authority', '--parent', '--derived', '--npt', '--eht',
      '--depends-on', '--key-phrases', '--body', '--body-file', '--acceptance', '--reason'],
    ['--column'],
  )],
  ['move', takesThese(['--clear-blocker', '--allow-skip', '--no-stage'], ['--approver', '--reason', '--superseded-by', '--expect-column'])],
  ['set', takesThese(['--no-bump', '--unset'], ['--approver', '--reason'])],
  ['append', takesThese(['--no-bump', '--create'])],
  ['check-box', takesThese(['--uncheck', '--no-bump'])],
  ['archive', takesThese(['--clear-blocker', '--allow-skip', '--no-stage'], ['--approver', '--as', '--reason', '--superseded-by'])],
])

/** Options of trddgrep that take a value wherever they stand. */
export const TRDD_GLOBAL_VALUED: readonly string[] = ['--design-dir', '--limit', '--column', '--min-severity', '--rule', '--key-phrase', '--path']
const TRDD_GLOBAL_SWITCHES = ['--porcelain', '--json', '--design-body', '--no-design-body', '--no-index', '--error-class']

/** Options of prrdgrep and specgrep that take a value wherever they stand. */
export const PILLAR_GLOBAL_VALUED: readonly string[] = ['--design-dir', '--limit', '--scope', '--meta', '--path', '--at-line', '--expect', '--replace']

/** The verbs of prrdgrep (`prrd`) or of specgrep (any other kind), which has no verb that writes a rule. */
export function pillarVerbs(kind: string): ReadonlyMap<string, PillarVerb> {
  const prrd = kind === 'prrd'
  const user = prrd ? ['--user'] : []
  const userForm = prrd ? ' [--user]' : ''
  const jsonForm = prrd ? ' | --json' : ''
  const json = prrd ? ['--json'] : []
  const verb = (usage: readonly string[], switches: readonly string[] = [], valued: readonly string[] = []): PillarVerb =>
    ({ usage, switches, valued, global: [] })
  const verbs: [string, PillarVerb][] = [
    ['list', verb([`list [--limit N] [--porcelain${jsonForm}]`], ['--porcelain', ...json], ['--limit'])],
    ['show', verb([`show <id> [--porcelain${jsonForm}]`, 'show --path <file>'], ['--porcelain', ...json], ['--path'])],
    ['edit', verb(
      [`edit <id> [--at-line N] (--expect X | --expect-blank) --replace Y [--allow-empty-replace]${userForm}`,
        'edit --path <document> --at-line N --expect X --replace Y'],
      [...EDIT_SWITCHES, ...user], [...EDIT_VALUED, '--path'],
    )],
    ['lint', verb(['lint'])],
    ['validate', verb(prrd ? ['validate', 'validate <TRDD ID or file path> [--json]'] : ['validate'], json)],
    ['env', verb(['env'])],
  ]
  if (prrd) {
    verbs.push(
      ['init', verb(['init [--scope project|local|user] [--upgrade]'], ['--upgrade'], ['--scope'])],
      ['add', verb(['add golden|silver "<text>" [--user] [--meta <key:value>]... [--porcelain]'], ['--user', '--porcelain'], ['--meta'])],
      ['set', verb(['set <id> <key> <value> [--no-bump] [--user]'], ['--no-bump', '--user'])],
      ['promote', verb(['promote <number> [--user] [--porcelain]'], ['--user', '--porcelain'])],
      ['demote', verb(['demote <number> [--user] [--porcelain]'], ['--user', '--porcelain'])],
    )
  }
  return new Map(verbs)
}

/** The verbs that have `option`. */
export function verbsWith(option: string, verbs: ReadonlyMap<string, VerbOptions>): string[] {
  return [...verbs].filter(([, o]) => [...o.switches, ...o.valued, ...o.global].includes(option)).map(([name]) => name)
}

/** "a", "a and b", "a, b and c". */
export function listed(names: readonly string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/**
 * The verb whose usage the line asks for: -h or --help behind the verb as an argument of its own, before the `--` end
 * marker, and not as the value of an option that takes one. WHY read from the raw line, before any option is parsed: a
 * request for help must run no code of the verb; `add silver -h` wrote a rule named "-h".
 */
export function helpVerb(argv: readonly string[], verbs: ReadonlyMap<string, VerbOptions>, globalValued: readonly string[]): string | undefined {
  let verb: string | undefined
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token === '--') return undefined
    if (globalValued.includes(token) || (verb !== undefined && verbs.get(verb)?.valued.includes(token))) {
      i++
      continue
    }
    const asks = token === '-h' || token === '--help'
    // In front of the verb, -h and --help are the help of the whole tool.
    if (verb === undefined) {
      if (asks) return undefined
      if (!token.startsWith('-')) verb = token
    } else if (asks && verbs.has(verb)) return verb
  }
  return undefined
}

/**
 * `trddgrep help` takes no option of another verb as a reason to refuse: the line of a call of help, without those
 * options and their values. Any other line comes back unchanged. --design-dir and --error-class stay.
 */
export function helpWithoutOptions(argv: readonly string[]): string[] {
  const valued = new Set([...TRDD_GLOBAL_VALUED, ...[...TRDD_VERBS.values()].flatMap((o) => o.valued)])
  const switches = new Set([...TRDD_GLOBAL_SWITCHES, ...[...TRDD_VERBS.values()].flatMap((o) => o.switches)])
  switches.delete('--error-class')
  const rest: string[] = []
  let first: string | undefined
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token === '--') {
      rest.push(...argv.slice(i))
      break
    }
    const name = token.split('=')[0]
    if (name === '--design-dir') {
      rest.push(token)
      if (name === token && i + 1 < argv.length) rest.push(argv[++i])
      continue
    }
    if (valued.has(name)) {
      if (name === token) i++
      continue
    }
    if (switches.has(token)) continue
    if (first === undefined && (token === '-h' || token === '--help' || !token.startsWith('-'))) first = token
    rest.push(token)
  }
  return first === 'help' || first === '--help' || first === '-h' ? rest : [...argv]
}
