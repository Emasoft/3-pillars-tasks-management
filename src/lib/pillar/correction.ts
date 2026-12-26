/**
 * cspell:ignore limt testng (misspelled on purpose)
 * The command that was very likely meant, for a refusal over one misspelled word (TRDD-GSRPMTMG): `move X testng` and `--limt 5` end with
 * `try: trddgrep move X testing`. It is printed and never run. Two such words, or two words that are equally near, and nothing is printed.
 * Of a long command line, which may hold a whole text, only the word is said.
 */
import process from 'node:process'
import { offerCorrection } from './finish'
import { shellWord, toolCommand } from './self-name'

/** Typing slips between two words: a letter too many, missing, wrong, or two of them swapped. */
function slips(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i]
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

/** The one word that `typed` is a misspelling of, or null. A short word takes one slip, one of eight letters or more takes two. */
export function nearest(typed: string, words: Iterable<string>): string | null {
  const allowed = typed.length < 8 ? 1 : 2
  const near = [...new Set(words)].map((word) => [slips(typed, word), word] as const).filter(([n]) => n > 0 && n <= allowed).sort(([a], [b]) => a - b)
  return near.length > 0 && near[0][0] !== near[1]?.[0] ? near[0][1] : null
}

const LONGEST = 300

/** A word of the command line that has to be one of a list: every option, and the arguments the tool names. */
export type Fixed = { index: number; words: readonly string[] }

/** The value of an option as such a word, whether it was typed `--column dev` or `--column=dev`. Of a list `dev,testng` only the wrong entry is one. */
export function valueOf(option: string, value: string, words: readonly string[], wrong = value, args: readonly string[] = process.argv.slice(2)): Fixed {
  const meant = words.map((word) => value.split(',').map((entry) => (entry.trim() === wrong ? word : entry)).join(','))
  const joined = args.indexOf(`${option}=${value}`)
  return joined >= 0 ? { index: joined, words: meant.map((word) => `${option}=${word}`) } : { index: args.indexOf(option) + 1, words: meant }
}

/** Registers what this run could have meant. `options` are all that this verb takes, with their dashes. */
export function correctFrom(tool: string, options: Iterable<string>, fixed: readonly Fixed[] = [], args: readonly string[] = process.argv.slice(2)): void {
  offerCorrection(() => {
    const known = new Set(options)
    const marker = args.indexOf('--')
    const wrong = args.flatMap((arg, index) => {
      const [name] = arg.split('=')
      const place = fixed.find((f) => f.index === index)
      if (place) return place.words.includes(arg) ? [] : [{ index, right: nearest(arg, place.words) }]
      if (!name.startsWith('--') || arg === '--' || (marker >= 0 && index > marker) || known.has(name)) return []
      const right = nearest(name, known)
      return [{ index, right: right && right + arg.slice(name.length) }]
    })
    const [only] = wrong
    if (wrong.length !== 1 || only.right === null) return null
    const { index, right } = only as { index: number; right: string }
    const command = [toolCommand(tool), ...args.map((arg, i) => shellWord(i === index ? right : arg))].join(' ')
    return command.length <= LONGEST ? command : `${shellWord(right)} instead of ${shellWord(args[index])}`
  })
}
