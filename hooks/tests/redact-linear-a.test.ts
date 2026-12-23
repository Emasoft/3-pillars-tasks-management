// The scans of redact take linear time (1 of 2), and the measurement that says so is itself checked.
import { describe, expect, test } from 'claude-code/testing'

import { MAX_TEXT_BYTES, byteLength, redact } from '../requirements-drafts/logic'
import { LINEAR_TEST, notLinear, repeated, runSize, staysLinear } from './linear-time'

// Fixtures are split so the secret scanner does not read them as live credentials; nothing is suppressed.
const shape = (...parts: string[]) => parts.join('')

describe('redact, linear time', () => {
  test('the size search stops where the 4n input would cross the size limit, counted in UTF-8 bytes', () => {
    // [unit, the largest n whose 4n input fits]: 1 byte a character, 3 (•), and 2 a UTF-16 unit (a
    // surrogate pair). A timer that reads 0 never reaches MIN_RUN_MS, so the search runs to the cap. At
    // the earlier cap of 1M characters every one of these 4n inputs was over the limit.
    for (const [unit, size] of [['a', 1 << 19], ['•', 1 << 18], ['😀', 1 << 18]] as const) {
      const make = repeated(unit)
      expect(runSize(make, () => 0)).toBe(size)
      expect(byteLength(make(size * 4))).toBeLessThanOrEqual(MAX_TEXT_BYTES)
      expect(byteLength(make(size * 8))).toBeGreaterThan(MAX_TEXT_BYTES)
      expect(byteLength(make((1 << 20) * 4))).toBeGreaterThan(MAX_TEXT_BYTES)
    }
  })
  test('the measurement reports a quadratic scan and passes a linear one', LINEAR_TEST, () => {
    // Short runs, because a quadratic scan of the usual size takes minutes to time on a loaded machine.
    const SHORT_RUN_MS = 5
    // Without this a change of the measurement that lets every shape pass would show nowhere.
    const make = repeated('a')
    const work = (steps: number): number => {
      let sum = 0
      for (let step = 0; step < steps; step += 1) sum += step & 7
      return sum
    }
    expect(notLinear({ quadratic: make }, (text) => work((text.length * text.length) / 64), SHORT_RUN_MS)).toHaveLength(1)
    expect(notLinear({ linear: make }, (text) => work(text.length * 100), SHORT_RUN_MS)).toEqual([])
  })
  // In each linearity test the growth check comes first: a quadratic regression fails it in seconds at a
  // few thousand characters, where the fixed inputs of up to 200,000 characters after it would take
  // minutes.
  staysLinear({
    'many short pairs': repeated('a=1&'),
    'names inside one reference': repeated('token=a://'),
    'one long credential value': repeated('token='),
    'inner references': repeated('token=$A;'),
    'many short references': repeated('token=$A '),
  })
  test('a long run with many separators is scanned once, not once per separator', LINEAR_TEST, () => {
    // The credential scan runs on every save; a quadratic scan of a 1 MB line would hang the press (found by
    // the code review of 2026-10-23).
    expect(redact('a=1&'.repeat(20_000)).count).toBe(0)
    // Credential names inside one long reference value: the scan resumes after the value.
    expect(redact('token=a://'.repeat(10_000)).count).toBe(0)
    // A long value that is itself a credential is one value, redacted at once.
    expect(redact('token='.repeat(20_000))).toEqual({ text: 'token=[REDACTED:assignment]', count: 1, kinds: { assignment: 1 } })
    // Inner references inside one long reference value: ; ends each inner value, so every inner value is short.
    expect(redact('token=$A;'.repeat(10_000)).count).toBe(0)
    // Many short reference values: each inner scan stays inside its own value.
    expect(redact('token=$A '.repeat(5_000)).count).toBe(0)
  })
  staysLinear({
    'quoted keys': repeated('"token":"a",'),
    'Go assignments': repeated('secret := '),
    'curl flags': repeated('curl -u a:b --password -x -p '),
    'authorization: token': repeated('authorization: token '),
    'open auth quotes': repeated('"auth": "'),
    'key block headers with no END': repeated('-----BEGIN PRIVATE KEY BLOCK '),
  })
  test('the scans added on 2026-10-24 stay linear on long repeated input', LINEAR_TEST, () => {
    // Quoted keys, command-line flags and the Authorization and Docker auth regexes, added on 2026-10-24
    // after a code review, each run on every save.
    // Every value after a credential name is redacted (a rule added on 2026-10-31), the one-letter ones
    // and curl's b included.
    expect(redact('"token":"a",'.repeat(20_000)).count).toBe(20_000)
    expect(redact('secret := '.repeat(20_000)).count).toBe(0)
    expect(redact('curl -u a:b --password -x -p '.repeat(10_000)).count).toBe(10_000)
    // authorization is a credential name (added on 2026-10-31): token is its scheme and the next
    // authorization: is the value, so every other pair holds one.
    expect(redact('authorization: token '.repeat(10_000)).count).toBe(5_000)
    expect(redact('"auth": "'.repeat(10_000)).count).toBe(0)
    expect(redact('-----BEGIN PRIVATE KEY BLOCK '.repeat(10_000)).count).toBe(0)
  })
  const begin = shape('-----BEGIN ', 'PRIVATE KEY-----')
  const block = `${begin}x${shape('-----END ', 'PRIVATE KEY-----')}`
  staysLinear({
    'key headers with no END': repeated(`${begin}\n`),
    'key blocks': repeated(block),
    'PuTTY private lines': repeated('Private-Lines: 99999999\n', 'PuTTY-User-Key-File-3: x\n'),
    'one long query value': repeated('?key='),
    'many short query values': repeated('&sig=a'),
    'many spans to merge': repeated('token=Xk29fjs82kdQ '),
  })
  test('the scans added on 2026-10-31 stay linear on long repeated input', LINEAR_TEST, () => {
    // Key blocks, PuTTY lines and query values read as spans to redact, and the merge of many spans, added
    // on 2026-10-31 when redaction replaced refusal, run on every save too.
    // Headers with no END line: the first body runs to the end of the text, and the scan ends there.
    expect(redact(`${begin}\n`.repeat(10_000)).count).toBe(1)
    // Blocks with an END line each: every END search starts after the last block.
    expect(redact(block.repeat(10_000)).count).toBe(10_000)
    // A huge Private-Lines count takes the rest of the text once.
    expect(redact('PuTTY-User-Key-File-3: x\n' + 'Private-Lines: 99999999\n'.repeat(10_000)).count).toBe(1)
    // One query value that runs on, and many short ones.
    expect(redact('?key='.repeat(20_000)).count).toBe(1)
    expect(redact('&sig=a'.repeat(20_000)).count).toBe(0)
    // Many separate secrets: 20,000 spans sorted and merged.
    expect(redact('token=Xk29fjs82kdQ '.repeat(20_000)).count).toBe(20_000)
  })
})
