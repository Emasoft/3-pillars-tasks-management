// The scans of redact take linear time (4 of 4; redact-linear-a.test.ts says how it is measured).
import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../requirements-drafts/logic'
import { LINEAR_TEST, repeated, staysLinear } from './linear-time'

describe('redact, linear time', () => {
  // The growth check comes first, as redact-linear-a.test.ts says.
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
