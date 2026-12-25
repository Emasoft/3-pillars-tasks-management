/**
 * How the three tools end, and of what kind a refusal was (issue 46, TRDD-6J0BA0JS).
 *
 * Exit 2 stands for a wrong option, a missing author, a rule that forbids the write, a file that changed meanwhile and a tool that could not
 * do its work. A program that calls a tool has to tell these apart, and the messages are for people. So every end that is not a success names
 * its class here, and the class is the last line on stderr when the caller asks for it. The messages, stdout and the exit codes do not
 * depend on it. tests/error-class.test.mjs refuses any other way to end with a code that is not 0.
 */
import process from 'node:process'

export const ERROR_CLASSES = [
  'USAGE', // the command line is wrong
  'AUTHOR', // no usable author, approver or assignee, or a text that is no identity
  'NOT-FOUND', // no such TRDD, rule, clause, section or corpus
  'RULE', // the command line is right and a rule refuses it
  'STALE', // the file changed since it was read: read it again and repeat
  'FAILED', // the tool could not do its work
  'PARTIAL', // the answer is there, but a document could not be read
] as const
export type ErrorClass = (typeof ERROR_CLASSES)[number]

let asked = false
let correction: () => string | null = () => null

/** Says whether this run prints the class: the option --error-class, or THREEP_ERROR_CLASS=1. Called before the arguments are read. */
export function askForErrorClass(option: boolean): void {
  asked = option || process.env.THREEP_ERROR_CLASS === '1'
}

/** What to print as `try:` when the command line itself is refused (correction.ts). */
export function offerCorrection(meant: () => string | null): void {
  correction = meant
}

/** Ends the tool. ANSWER is an end with 1 that is no error: a search without a hit, a lint with findings. */
export function finish(code: number, errorClass: ErrorClass | 'ANSWER'): never {
  const meant = errorClass === 'USAGE' || errorClass === 'RULE' ? correction() : null
  if (meant !== null) process.stderr.write(`try: ${meant}\n`)
  if (asked && code !== 0 && errorClass !== 'ANSWER') process.stderr.write(`error-class: ${errorClass}\n`)
  process.exit(code)
}

/** An error that carries its class to the place where the tool ends. */
export function classedError(errorClass: ErrorClass, message: string): Error {
  return Object.assign(new Error(message), { errorClass })
}

/** The class of a caught error. One that names none has the class given here, and a fault of the system is always FAILED. */
export function classOfError(err: unknown, unnamed: ErrorClass = 'FAILED'): ErrorClass {
  const { errorClass, code } = (err ?? {}) as { errorClass?: ErrorClass; code?: unknown }
  return errorClass ?? (typeof code === 'string' ? 'FAILED' : unnamed)
}

/** The class of a result of the TRDD store that is not ok. */
export function classOfResult({ status, errorClass }: { status?: number; errorClass?: ErrorClass }): ErrorClass {
  return errorClass ?? (status === 404 ? 'NOT-FOUND' : status === 400 ? 'USAGE' : status === 409 ? 'RULE' : 'FAILED')
}
