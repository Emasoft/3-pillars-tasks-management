/**
 * For every test that starts a session: 60 s instead of the 5 s after which the kit stops a test (TRDD-EG2D8LRO).
 *
 * The 5 s are a watch against a test that hangs, not a check. These tests check what the mod did, on a clock of their own; how long the
 * machine took says nothing about the mod. With a load of 500, two of them that do almost no work passed 5 s by 0.2 s and stopped a release.
 */
export const SLOW = { timeoutMs: 60_000 }

/**
 * How long a helper waits in real time for a run to end, so that it can say what is missing before the kit stops the test. It has to
 * follow the watch above: at 4 s, right for a watch of 5 s, it stopped a release when a run took 7 s under load (TRDD-2VX3AEHD).
 */
export const GIVE_UP_MS = SLOW.timeoutMs - 10_000
