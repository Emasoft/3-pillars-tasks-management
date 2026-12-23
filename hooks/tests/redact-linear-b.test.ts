// The scans of redact take linear time (2 of 2; the first half says how it is measured).
import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../requirements-drafts/logic'
import { LINEAR_TEST, repeated, staysLinear } from './linear-time'

describe('redact, linear time', () => {
  // In each linearity test the growth check comes first: a quadratic regression fails it in seconds at a
  // few thousand characters, where the fixed inputs of up to 200,000 characters after it would take
  // minutes.
  staysLinear({
    'a quote that never closes': repeated('a', 'password: "'),
    'a backslash run before the quote': repeated('\\', 'password: "', '"'),
    'a backslash run in escaped JSON': repeated('\\', 'password: \\"', '"'),
    'escaped names': repeated('\\"api_key\\":'),
  })
  test('the quoted-value reader stays linear on long input', LINEAR_TEST, () => {
    // A quoted value runs to its closing quote or the line end, and a backslash run is counted once (both
    // added on 2026-10-31 after a review).
    const size = 200_000
    // A quote that never closes, on one line: one value, the rest of the text.
    expect(redact('password: "' + 'a'.repeat(size)).count).toBe(1)
    // A long run of backslashes before the closing quote, plain and in an escaped JSON line.
    expect(redact('password: "' + '\\'.repeat(size) + '"').count).toBe(1)
    expect(redact('password: \\"' + '\\'.repeat(size) + '"').count).toBe(1)
    // Escaped names, each with its separator: every walk back stops at the previous separator. Each
    // value is the next escaped name, so every separator but the last has one. The name is api_key, not
    // password: since 2026-11-03 the word password is a placeholder, so a value of password is no secret.
    expect(redact('\\"api_key\\":'.repeat(size / 20)).count).toBe(size / 20 - 1)
  })
  staysLinear({
    'one run with no host': repeated('u:p@'),
    'a colon run then @': repeated(':', '', '@'),
    'many user:password@host': repeated('u:p@h.example.com '),
    'hex runs that end in a word': repeated('a'.repeat(70) + 'g '),
    'hex runs of 63': repeated('f'.repeat(63) + ' '),
    'hex runs of 64': repeated('f'.repeat(64) + ' '),
    'Authorization with no known scheme': repeated('Authorization: Custom '),
    'a quoted scheme word': repeated('"token": "Bearer '),
    'bare bearer words': repeated('bearer '),
  })
  test('the scans added in the verify round of 2026-10-31 stay linear on long input', LINEAR_TEST, () => {
    // user:password@host runs, hex runs and Authorization values, added on 2026-10-31, run on every save.
    // One run with no host after its @: read once, nothing redacted.
    expect(redact('u:p@'.repeat(50_000)).count).toBe(0)
    expect(redact(':'.repeat(200_000) + '@').count).toBe(0)
    expect(redact('u:p@h.example.com '.repeat(10_000)).count).toBe(10_000)
    // Hex runs that end inside a word, of 63 digits, and of 64.
    expect(redact(('a'.repeat(70) + 'g ').repeat(3_000)).count).toBe(0)
    expect(redact(('f'.repeat(63) + ' ').repeat(3_000)).count).toBe(0)
    expect(redact(('f'.repeat(64) + ' ').repeat(3_000)).count).toBe(3_000)
    // Authorization values and scheme words.
    expect(redact('Authorization: Custom '.repeat(10_000)).count).toBe(10_000)
    expect(redact('"token": "Bearer '.repeat(10_000)).count).toBe(10_000)
    expect(redact('bearer '.repeat(20_000)).count).toBe(10_000)
  })
  // cspell:disable
  staysLinear({
    'JWT starts after a -': repeated('-eyJ'),
    'JWT parts cut short': repeated('eyJx.eyJx.'),
    'PyPI prefixes': repeated('-pypi-AgE'),
    'Stripe webhook prefixes': repeated('whsec_'),
    'type annotations': repeated('apiKey: string = '),
    'names about a secret': repeated('token_url: a '),
    'labels after a name': repeated('token=[REDACTED:assignment] '),
    'PuTTY label lines': repeated('Private-Lines: 1\n[REDACTED:putty-key]\n', 'PuTTY-User-Key-File-3: x\n'),
  })
  test('the scans added on 2026-11-03 stay linear on long input', LINEAR_TEST, () => {
    // The JWT pattern, which was quadratic on -eyJ-eyJ... (every eyJ after a - was a place a scan could
    // start, measured on 2026-11-01), the shapes adapted from secret-shield, the type annotation, names
    // about a secret, and the labels a second redact leaves as they are, all added on 2026-11-03.
    // No JWT in either: a - before eyJ is no start, and each part is cut short by the next dot.
    expect(redact('-eyJ'.repeat(25_000)).count).toBe(0)
    expect(redact('eyJx.eyJx.'.repeat(10_000)).count).toBe(0)
    // One PyPI token, the whole run after its first -: nothing ends the class.
    expect(redact('-pypi-AgE'.repeat(10_000))).toEqual({ text: '-[REDACTED:pypi-token]', count: 1, kinds: { 'pypi-token': 1 } })
    expect(redact('whsec_'.repeat(20_000)).count).toBe(0)
    // Each annotation's value is the next name and its colon, so every other pair holds one.
    expect(redact('apiKey: string = '.repeat(10_000)).count).toBe(5_000)
    expect(redact('token_url: a '.repeat(10_000)).count).toBe(0)
    const labels = 'token=[REDACTED:assignment] '.repeat(10_000)
    expect(redact(labels)).toEqual({ text: labels, count: 0, kinds: {} })
    const putty = 'PuTTY-User-Key-File-3: x\n' + 'Private-Lines: 1\n[REDACTED:putty-key]\n'.repeat(10_000)
    expect(redact(putty)).toEqual({ text: putty, count: 0, kinds: {} })
  })
  // cspell:enable
})
