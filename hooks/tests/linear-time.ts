// The growth measurement of the linearity tests (redact-linear-*.test.ts). Its own module, so its files share it.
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
// The rounds of one measurement: ROUNDS, and more while the ratio is over the limit, at most MAX_ROUNDS. The ratio is the
// median of the ratios of the rounds, each of the two sizes timed one right after the other. It was the fastest time of one
// size over the fastest of the other, and that failed a publish on good code (16.3, 3.7, 24.5 on 2026-12-23): under load one
// scan runs at two speeds, six times apart, for seconds at a time, so one lucky run of the small text against none of the
// large one read as growth. The two runs of a round mostly share their speed. Measured that day at a load average of 100 to
// 130, 45 series of ten rounds: linear shapes read 2.5 to 6.4 by the median and 1.3 to 12.8 by the fastest, a quadratic
// scan 11 to 60 by the median. In a simulation on those times, 40,000 verdicts a shape, the linear ones failed in 0 and
// 0.015 percent, against 0.3 and 0 percent before, and every quadratic one was reported.
const ROUNDS = 5
const MAX_ROUNDS = 15
// The kit's timeoutMs cannot stop a synchronous test: it fails the test only once the body returns
// (measured on 2026-10-31 with claude plugin test 2.1.316: a 20 s busy loop under timeoutMs 2000 ran
// the full 20 s, then failed). The measurement bounds its own work instead: the size search (runSize)
// stops at MIN_RUN_MS or at its size cap, and each shape is measured at most three times. So this
// timeout names a test that ran too long, and nothing around the kit run stops a hang (the comment
// named tests/test_mod_tests.py, which does not exist). The kit runs each test file in its own process,
// all at once, and the tests of one file one after another.
// The linearity tests are in four files, because the kit runs each file in a process of its own and stops one after 600 s:
// in one file they took 571 s at a load average of 190, in two 588 and 527 s on 2026-12-24.
export const LINEAR_TEST = { timeoutMs: 140_000 }

/** An input of at least size characters: unit repeated, after head and before tail. */
export const repeated = (unit: string, head = '', tail = '') => (size: number) =>
  head + unit.repeat(Math.ceil(size / unit.length)) + tail

/** What is timed: redact, but for the tests of the measurement itself. */
export type Scan = (text: string) => unknown

/** Reads the time in milliseconds. The tests of the measurement itself pass one that counts work, which no load can change. */
export type Clock = () => number
const realTime: Clock = () => performance.now()

/** The time of runs scans of text, back to back, in milliseconds. */
function timed(text: string, runs: number, scan: Scan, clock: Clock): number {
  const begin = clock()
  for (let run = 0; run < runs; run += 1) scan(text)
  return clock() - begin
}

/** The warm time of text: one untimed run, then the faster of two timed runs. */
function warmTime(text: string, scan: Scan, clock: Clock): number {
  timed(text, 1, scan, clock)
  return Math.min(timed(text, 1, scan, clock), timed(text, 1, scan, clock))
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
export function runSize(make: (size: number) => string, warm: (text: string) => number): number {
  let size = MIN_RUN_SIZE
  while (byteLength(make(size * 8)) <= MAX_TEXT_BYTES && warm(make(size)) < MIN_RUN_MS) size *= 2
  return size
}

/**
 * t(4n) / t(n) for one input shape, measured warm: the size search runs each input untimed first, and
 * the two inputs measured are each run once untimed before timing, so neither time includes compiling
 * the patterns, which would raise t(n) and hide a quadratic scan. The ratio is taken in each round, where
 * a burst of load slows both sizes alike, and the median of the rounds counts (see ROUNDS). t(n) is a quarter of four runs back to back, so each timed block holds the same work as one run at 4n: on a loaded machine a short run can
 * slip in between two preemptions or garbage collections while a long one cannot (timed one run each,
 * linear scans showed ratios of 8.2 to 13.1 at a load average of 225, measured on 2026-10-31).
 */
function growth(make: (size: number) => string, scan: Scan, clock: Clock): { ratio: number; large: number } {
  const size = runSize(make, (text) => warmTime(text, scan, clock))
  const small = make(size)
  const large = make(size * 4)
  timed(small, 1, scan, clock)
  timed(large, 1, scan, clock)
  let fastLarge = Infinity
  const ratio = medianGrowth(() => {
    const quarter = timed(small, 4, scan, clock) / 4
    const whole = timed(large, 1, scan, clock)
    fastLarge = Math.min(fastLarge, whole)
    return whole / quarter
  })
  return { ratio, large: fastLarge }
}

/**
 * The median of the ratios that `round` gives: of ROUNDS, and of up to MAX_ROUNDS while it is over the limit. Two rounds are
 * added at a time, so the count stays odd: the median of an even count is a mean, and it let a quadratic scan through.
 */
export function medianGrowth(round: () => number): number {
  const ratios = Array.from({ length: ROUNDS }, round)
  const median = () => ratios.toSorted((a, b) => a - b)[ratios.length >> 1]!
  while (ratios.length < MAX_ROUNDS && median() >= GROWTH_LIMIT) ratios.push(round(), round())
  return median()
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
export function notLinear(shapes: Record<string, (size: number) => string>, scan: Scan = redact, clock: Clock = realTime): string[] {
  const slow: string[] = []
  for (const [name, make] of Object.entries(shapes)) {
    let fastest = Infinity
    const ratios: number[] = []
    let high = 0
    while (high < 2 && ratios.length - high < 2) {
      const { ratio, large } = growth(make, scan, clock)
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
