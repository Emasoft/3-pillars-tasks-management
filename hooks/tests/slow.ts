/**
 * For every test that starts a session: 60 s instead of the 5 s after which the kit stops a test (TRDD-EG2D8LRO).
 *
 * The 5 s are a watch against a test that hangs, not a check. These tests check what the mod did, on a clock of their own; how long the
 * machine took says nothing about the mod. With a load of 500, two of them that do almost no work passed 5 s by 0.2 s and stopped a release.
 */
export const SLOW = { timeoutMs: 60_000 }
