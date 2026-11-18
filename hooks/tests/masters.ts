// The master switch of each integrated mod, seeded in the kit test worlds. This plugin holds one mod,
// requirements-drafts, which has no master switch, so MASTERS is empty and seedMasters registers nothing (port card
// TRDD-SODNXZNY). The exports keep the source's shape, so the test worlds that call seedMasters stay as they are; a mod
// added later whose master switch is on by default names its key here.
import { envelopeOf } from '../switches/logic'

/** The store key of each integrated mod's master switch, by mod. */
export const MASTERS: Readonly<Record<string, string>> = {}

/** A world's own answer for a key: what its store.get answers, or undefined when it stores nothing there. */
export type StoreRead = (key: string) => { value: unknown } | { deny: string } | undefined

export type Seed = {
  /** The mod this test file tests: the world answers its master itself. */
  own?: string
  /** A master the world stores nothing for answers on, not off (the integration tests, where every mod runs). */
  allOn?: boolean
  read: StoreRead
}

/** Registers the seeded answers; call it before the world's plain store.get answer, or that answer wins. */
export function seedMasters(on: any, seed: Seed): void {
  for (const [mod, key] of Object.entries(MASTERS)) {
    if (mod === seed.own) continue
    on('store.get', { key }, async () => seed.read(key) ?? { value: await envelopeOf(key, seed.allOn === true, 1) })
  }
}
