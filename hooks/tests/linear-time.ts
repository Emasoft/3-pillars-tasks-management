// The growth measurement of the linearity tests (redact-linear-*.test.ts). Its own module, so both files share it.
import { expect, test } from 'claude-code/testing'

import { MAX_TEXT_BYTES, byteLength, redact } from '../requirements-drafts/logic'

// Linear-time checks: absolute time bounds failed when other test runs loaded the machine, so each
// check times one input shape at n and 4n characters and bounds t(4n) / t(n), which cancels the
// machine's speed: about 4 for a linear scan, about 16 for a quadratic one.
const GROWTH_LIMIT = 8
// The smaller input must take at least this long when warm, well above timer noise: n doubles from
// MIN_RUN_SIZE until it does. A small start finds a quadratic scan at a few thousand characters,
// where its 4n run takes 16 to 64 times MIN_RUN_MS. 50 ms, not 20: measured inside claude plugin
// test on 2026-10-31, two runs at once at a load average of 52 to 124, 300 single measurements of the
// linear shapes below at each value, the two interleaved: at 20 ms 17 reached 8 (up to 34.1) and 69
// fell below 3; at 50 ms 8 reached 8 (up to 13.9) and 36 fell below 3, for about twice the time. Five
// fast shapes can reach the size cap of runSize first and are timed there (21 ms or more a run then).
const MIN_RUN_MS = 50
const MIN_RUN_SIZE = 1 << 10
// A shape whose fastest run at 4n takes longer than this is slow. It replaces a limit of 60 s on all the measurements of
// a shape, which are at least 58 quarters of such a run: the same limit on a quiet machine, but the fastest run does not
// grow with the load, and the sum did (TRDD-IEYM490T).
const SLOW_RUN_MS = 4_000
// The rounds of one measurement: at least the first; then, while the ratio is over the limit, until STALE_ROUNDS in a row
// found no shorter time for either size, at most MAX_ROUNDS. The fastest times only come down, towards the true ones, so
// noise leaves the ratio and a quadratic scan does not: at a load average of 190 three rounds read 28.2 and 9.4 for a
// linear shape, and this read 17.0 and 17.4 for a quadratic one (2026-12-22). Six, not three: with three stale rounds one of
// 114 linear readings was still taken for quadratic (9.5, 4.4, 14.8).
const ROUNDS = 3
const STALE_ROUNDS = 6
const MAX_ROUNDS = 30
// The kit's timeoutMs cannot stop a synchronous test: it fails the test only once the body returns
// (measured on 2026-10-31 with claude plugin test 2.1.316: a 20 s busy loop under timeoutMs 2000 ran
// the full 20 s, then failed). The measurement bounds its own work instead: the size search (runSize)
// stops at MIN_RUN_MS or at its size cap, and each shape is measured at most three times. So this
// timeout names a test that ran too long, and nothing around the kit run stops a hang (the comment
// named tests/test_mod_tests.py, which does not exist). The kit runs each test file in its own process,
// all at once, and the tests of one file one after another.
// The linearity tests are in two files, because the kit runs each file in a process of its own and stops one after 600 s:
// in one file they took 571 s at a load average of 190.
export const LINEAR_TEST = { timeoutMs: 140_000 }

/** An input of at least size characters: unit repeated, after head and before tail. */
export const repeated = (unit: string, head = '', tail = '') => (size: number) =>
  head + unit.repeat(Math.ceil(size / unit.length)) + tail

/** What is timed: redact, but for the tests of the measurement itself. */
export type Scan = (text: string) => unknown

/** The time of runs scans of text, back to back, in milliseconds. */
function timed(text: string, runs: number, scan: Scan): number {
  const begin = performance.now()
  for (let run = 0; run < runs; run += 1) scan(text)
  return performance.now() - begin
}

/** The warm time of text: one untimed run, then the faster of two timed runs. */
function warmTime(text: string, scan: Scan): number {
  timed(text, 1, scan)
  return Math.min(timed(text, 1, scan), timed(text, 1, scan))
}

/**
 * The n a shape is measured at: n doubles from MIN_RUN_SIZE until a warm run of n characters takes
 * MIN_RUN_MS, and stops where doubling again would put the 4n input over MAX_TEXT_BYTES in UTF-8
 * bytes, the unit the limit counts. redact has no size check (saveDraft redacts, then refusal checks
 * the size), so an input over the limit is still scanned in full; the cap keeps every timed input one
 * the mod can store, and keeps the check meaningful should redact ever skip a text it would refuse.
 * The earlier cap of 1M characters timed 4n inputs of 4,194,304 characters, over the limit even in
 * ASCII. The timer is a parameter so a test can run the search with one that never reaches MIN_RUN_MS.
 */
export function runSize(make: (size: number) => string, warm: (text: string) => number, minRunMs = MIN_RUN_MS): number {
  let size = MIN_RUN_SIZE
  while (byteLength(make(size * 8)) <= MAX_TEXT_BYTES && warm(make(size)) < minRunMs) size *= 2
  return size
}

/**
 * t(4n) / t(n) for one input shape, measured warm: the size search runs each input untimed first, and
 * the two inputs measured are each run once untimed before timing, so neither time includes compiling
 * the patterns, which would raise t(n) and hide a quadratic scan. Each time is the fastest of ROUNDS, or
 * of more while the ratio is over the limit, the two sizes interleaved so a burst of load slows both
 * alike. t(n) is a quarter of four runs back to back, so each timed block holds the same work as one run at 4n: on a loaded machine a short run can
 * slip in between two preemptions or garbage collections while a long one cannot (timed one run each,
 * linear scans showed ratios of 8.2 to 13.1 at a load average of 225, measured on 2026-10-31).
 */
function growth(make: (size: number) => string, scan: Scan, minRunMs: number): { ratio: number; large: number } {
  const size = runSize(make, (text) => warmTime(text, scan), minRunMs)
  const small = make(size)
  const large = make(size * 4)
  timed(small, 1, scan)
  timed(large, 1, scan)
  let fastSmall = Infinity
  let fastLarge = Infinity
  let stale = 0
  for (let run = 0; run < ROUNDS || (run < MAX_ROUNDS && stale < STALE_ROUNDS && fastLarge / fastSmall >= GROWTH_LIMIT); run += 1) {
    const [smallBefore, largeBefore] = [fastSmall, fastLarge]
    fastSmall = Math.min(fastSmall, timed(small, 4, scan) / 4)
    fastLarge = Math.min(fastLarge, timed(large, 1, scan))
    // Within 2 percent is the timer's own spread, not a shorter time.
    stale = fastSmall < smallBefore * 0.98 || fastLarge < largeBefore * 0.98 ? 0 : stale + 1
  }
  return { ratio: fastLarge / fastSmall, large: fastLarge }
}

/**
 * Each shape whose time grows by GROWTH_LIMIT or more when its input grows fourfold, or that is slow.
 * GROWTH_LIMIT is 4 to the power 1.5, the ratio of a scan that grows as n^1.5: the check catches
 * quadratic scans (about 16) and worse, not every scan that grows faster than linear: one between
 * linear and n^1.5 passes (n log n reads about 4.5). It is not lower because load pushes single
 * measurements of linear shapes over 8 (up to 13.9, measured on 2026-10-31), and a lower limit lets
 * more of them agree on a false failure.
 * A verdict needs two measurements that agree, the median of three stopped once two agree: while
 * three test runs shared the machine, 3 of 270 single measurements of linear shapes reached 8 and
 * others fell to 1.2, which for a quadratic scan would read about 5 (measured on 2026-10-31).
 */
export function notLinear(shapes: Record<string, (size: number) => string>, scan: Scan = redact, minRunMs = MIN_RUN_MS): string[] {
  const slow: string[] = []
  for (const [name, make] of Object.entries(shapes)) {
    let fastest = Infinity
    const ratios: number[] = []
    let high = 0
    while (high < 2 && ratios.length - high < 2) {
      const { ratio, large } = growth(make, scan, minRunMs)
      fastest = Math.min(fastest, large)
      ratios.push(ratio)
      if (ratio >= GROWTH_LIMIT) high += 1
    }
    if (high >= 2) slow.push(`${name}: t(4n)/t(n) = ${ratios.map((ratio) => ratio.toFixed(1)).join(', ')}`)
    if (fastest > SLOW_RUN_MS) slow.push(`${name}: a run at 4n takes ${fastest.toFixed(0)} ms, over ${SLOW_RUN_MS}`)
  }
  return slow
}

/**
 * One test for each shape, so LINEAR_TEST's limit holds for one measurement: a test of nine shapes passed it on a loaded
 * machine with every ratio right (TRDD-IEYM490T).
 */
export function staysLinear(shapes: Record<string, (size: number) => string>): void {
  for (const [name, make] of Object.entries(shapes)) {
    test(`stays linear: ${name}`, LINEAR_TEST, () => {
      expect(notLinear({ [name]: make })).toEqual([])
    })
  }
}
