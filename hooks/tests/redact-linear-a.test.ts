// The scans of redact take linear time (1 of 4), and the measurement that says so is itself checked.
import { describe, expect, test } from 'claude-code/testing'

import { MAX_TEXT_BYTES, byteLength, redact } from '../requirements-drafts/logic'
import { LINEAR_TEST, medianGrowth, notLinear, repeated, runSize, staysLinear } from './linear-time'
import { SLOW } from './slow'

describe('redact, linear time', () => {
  test('the size search stops where the 4n input would cross the size limit, counted in UTF-8 bytes', SLOW, () => {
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
  test('the measurement reports a quadratic scan and passes a linear one', SLOW, () => {
    // Without this a change of the measurement that lets every shape pass would show nowhere. The clock counts the work of each scan,
    // so the verdict is exact and takes no time: with real scans it took 149 s under load and stopped a release (TRDD-2VX3AEHD).
    const verdict = (cost: (length: number) => number): string[] => {
      let at = 0
      return notLinear({ shape: repeated('a') }, (text) => { at += cost(text.length) }, () => at)
    }
    expect(verdict((n) => n * n / 1e6)).toEqual(['shape: t(4n)/t(n) = 16.0, 16.0'])
    expect(verdict((n) => n ** 1.6 / 1e4)).toEqual(['shape: t(4n)/t(n) = 9.2, 9.2'])
    expect(verdict((n) => n * Math.log2(n) / 1e4)).toEqual([])
    expect(verdict((n) => n / 1e3)).toEqual([])
    expect(verdict((n) => n / 50)).toEqual([])
    // Linear, and slow all the same.
    expect(verdict((n) => n * 1.1)).toEqual(['shape: a run at 4n takes 4506 ms, over 4000'])
  })
  test('real timings of a loaded machine are read right', () => {
    // [t(n), t(4n)] in ms, round by round, measured on 2026-12-23 at a load average of 100 to 130. The fastest times of the
    // first read 12.8, over the limit of 8, because only the small text met a fast moment.
    const linear = [[10.56, 511.41], [89.78, 223.61], [105.88, 300.53], [90.54, 313.21], [75.11, 244.84], [77.53, 135.19], [54.5, 242.6], [98.57, 220.32], [15.96, 323.72], [60.04, 419.56]]
    const quadratic = [[8.72, 839.88], [7.94, 680.94], [57.76, 639.87], [67.3, 730.99], [98.15, 651.77], [47.65, 693.98], [69.09, 576.27], [8.91, 1283.32], [71.6, 348.4], [100.24, 651.2]]
    // From every round on, and round again: a verdict must not hang on where the measurement began.
    const read = (rounds: number[][], from: number) => {
      let at = from
      return medianGrowth(() => {
        const [small, large] = rounds[at++ % rounds.length]!
        return large! / small!
      })
    }
    for (let from = 0; from < linear.length; from += 1) {
      expect(read(linear, from)).toBeLessThan(8)
      expect(read(quadratic, from)).toBeGreaterThan(8)
    }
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
})
