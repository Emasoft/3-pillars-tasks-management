/**
 * The key phrases by which a TRDD is found (spec 3P-FLD-300; USER, 2026-12-23).
 *
 * A key phrase is one precise subject in lower-case words joined by hyphens. It is searched and stored as a whole, because similar
 * ones exclude each other: `frontend-testing` is not `backend-testing`. A leaf: the index, the search and the writers share it.
 */
import { refValues, splitFlowList } from './trdd-vocabulary'

const PHRASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** The entries of a `key-phrases` value as written, each once. */
export function phraseEntries(value: unknown): string[] {
  return [...new Set(typeof value === 'string' ? splitFlowList(value) : refValues(value))]
}

/** The well-formed key phrases of a value. A malformed one is no key phrase; lint names it. */
export function keyPhrases(value: unknown): string[] {
  return phraseEntries(value).filter((p) => PHRASE_RE.test(p))
}

export const malformedPhrases = (value: unknown): string[] => phraseEntries(value).filter((p) => !PHRASE_RE.test(p))

/** The refusal for entries that are no key phrase, or null. */
export function keyPhraseRefusal(value: unknown): string | null {
  const bad = malformedPhrases(value)
  if (bad.length === 0) return null
  return `${bad.map((b) => JSON.stringify(b)).join(', ')} is no key phrase: one precise subject in lower-case words joined by hyphens, such as frontend-testing`
}

export const keyPhrasesValue = (value: unknown): string => `[${keyPhrases(value).join(', ')}]`
