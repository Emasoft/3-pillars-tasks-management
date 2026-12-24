// The scans of redact take linear time (2 of 4; redact-linear-a.test.ts says how it is measured).
import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../requirements-drafts/logic'
import { LINEAR_TEST, repeated, staysLinear } from './linear-time'

describe('redact, linear time', () => {
  // The growth check comes first, as redact-linear-a.test.ts says.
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
})
