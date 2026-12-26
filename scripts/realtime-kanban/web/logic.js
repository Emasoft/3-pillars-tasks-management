// The rules of the page that need no browser: tests/realtime-kanban-page.test.mjs runs them in Node.

export const RECENT_MS = 3 * 60 * 1000

// ---- project colours ----

// No hue near 25: red says "blocked" on this page and nothing else.
const BASE_HUES = [45, 73, 100, 128, 155, 183, 210, 238, 265, 293, 320, 348]
/** Twelve hues, then the hues between them in a deeper tone: the tone is what keeps 24 apart. */
export const PALETTE = [...BASE_HUES.map((hue) => ({ hue, tone: 0 })), ...BASE_HUES.map((hue) => ({ hue: (hue + 14) % 360, tone: 1 }))]

export function createColours() {
  const given = new Map()
  const taken = new Set()
  return (key) => {
    const known = given.get(key)
    if (known) return known
    let hash = 0
    for (const ch of key) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
    let colour = { hue: hash % 360, tone: hash % 2 }
    // Steps of 7 visit all 24 and keep two neighbours in the list far apart in hue.
    for (let i = 0; i < PALETTE.length; i++) {
      const at = (hash + i * 7) % PALETTE.length
      if (taken.has(at)) continue
      taken.add(at)
      colour = PALETTE[at]
      break
    }
    given.set(key, colour)
    return colour
  }
}

// ---- switchboard ----

/** `on` keeps a project that went away, so it comes back as the reader left it. */
export const createSwitches = () => ({ present: new Set(), on: new Map() })

export const isOn = (switches, key) => switches.on.get(key) === true
export const allOn = (switches) => [...switches.present].every((key) => isOn(switches, key))
export const noneOn = (switches) => switches.present.size > 0 && ![...switches.present].some((key) => isOn(switches, key))

/** A project never seen before is on only when All was on before it came. */
export function admit(switches, keys) {
  const all = allOn(switches)
  switches.present = new Set(keys)
  for (const key of switches.present) if (!switches.on.has(key)) switches.on.set(key, all)
}

export function toggleProject(switches, key) {
  switches.on.set(key, !isOn(switches, key))
}

export function toggleAll(switches) {
  const next = !allOn(switches)
  for (const key of [...switches.on.keys(), ...switches.present]) switches.on.set(key, next)
}

// ---- blockers ----

const DONE = new Set(['complete', 'completed', 'published', 'live', 'live_auditing', 'superseded', 'cancelled'])

/** Whether a project goes by a name: that of its folder, or that of its repository. */
const isNamed = ({ name, repo }, wanted) => name.toLowerCase() === wanted.toLowerCase() || repo?.split('/')[1] === wanted.toLowerCase()

/** The cards a blocked-by entry means: those of the same project, else those of any other. `find(id)` lists the cards with an id. */
export function blockerCards(card, ref, find) {
  // A card of another project may be written project:TRDD-id, or gh:project/ID#0.
  const far = /^([\w.-]+):TRDD-([A-Z0-9]{8})$/i.exec(ref) ?? /^(?:gh:)?([\w.-]+)\/([A-Z0-9]{8})(?:#\d+)?$/.exec(ref)
  if (far) return find(far[2].toUpperCase()).filter((c) => isNamed(c.project, far[1]))
  const found = find(ref)
  const own = found.filter((c) => c.project.key === card.project.key)
  return own.length ? own : found
}

/**
 * The keys of the projects a blocked-by entry means as a whole: an issue (gh:owner/repo#12 or gh:repo#12), a repository,
 * or a name.
 * The repository is asked first: a folder is often not named after it.
 */
export function blockerProjects(ref, projects) {
  const [, repo, name] = /^(?:gh:|project:)?(?:([\w.-]+\/[\w.-]+)|([\w.-]+))(?:#\d+)?$/i.exec(ref.split(/\s/)[0]) ?? []
  if (!repo && !name) return []
  const known = [...projects]
  const keys = (test) => known.filter(test).map((p) => p.key)
  const same = keys((p) => repo && p.repo === repo.toLowerCase())
  // With an owner given, a project whose repository is known and is another one is not meant.
  return same.length ? same : keys((p) => isNamed(p, name ?? repo.split('/')[1]) && !(repo && p.repo))
}

/** The one blocker a card names: the oldest that is still open, else the first of the list as written. */
export function firstBlocker(card, find) {
  let first = null
  for (const ref of card.blockers ?? []) {
    for (const blocker of blockerCards(card, ref, find)) {
      if (DONE.has(blocker.column)) continue
      if (!first || (blocker.created || Infinity) < (first.created || Infinity)) first = blocker
    }
  }
  return first ? first.id : (card.blockers?.[0] ?? '')
}

// ---- glow ----

const PULSE_MS = 2400
const PEAK = 0.8

/** How strong the glow is at an age, without the pulse. */
export const glowAt = (age) => PEAK * Math.max(0, 1 - Math.max(0, age) / RECENT_MS)

/** Levels of the whole glow, one per half pulse, evenly spaced: the pulse and its slow end are one animation. */
export function pulseLevels() {
  const steps = Math.round((RECENT_MS / PULSE_MS) * 2)
  return Array.from({ length: steps + 1 }, (_, i) => glowAt((i / steps) * RECENT_MS) * (i % 2 ? 0.35 : 1))
}

// ---- halo ----

/** How long the halo of a changed card lasts. */
export const HALO_MS = 60 * 60 * 1000
const MINUTE = 60 * 1000
const HALO_STEPS = 40
const between = (from, to, share) => from + (to - from) * share

/**
 * The halo of a card at an age, or null when it is over. The strength falls fast at first and slowly later: 1 at once, about a half after six
 * minutes, a quarter after twenty. It moves in steps, because each new shadow has to be painted. The hue goes from cyan over blue to purple: it
 * cools, and never comes near the red that says blocked. The pulse gets slower and shallower.
 */
export function haloAt(age) {
  const past = Math.max(0, age)
  if (past >= HALO_MS) return null
  const strength = Math.ceil((1 - Math.log1p(past / MINUTE) / Math.log1p(HALO_MS / MINUTE)) * HALO_STEPS) / HALO_STEPS
  return { strength, hue: Math.round(between(310, 195, strength)), period: Math.round(between(6000, 2600, strength)), low: between(0.85, 0.35, strength) }
}

/** `calm`, and also true while the address ends in #still. A page has one address, so only `calm` can change. */
export const steadyOf = (calm, address) => ({
  get matches() { return calm.matches || address.hash === '#still' },
  addEventListener: (type, listener) => calm.addEventListener(type, listener),
})

// ---- words ----

export const words = (text) => text.match(/\s+|\S+/g) ?? []

const TABLE_CELLS = 4e6

function matchByTable(a, b, a0, a1, b0, b1, out) {
  const n = a1 - a0
  const m = b1 - b0
  const width = m + 1
  const best = new Uint16Array((n + 1) * width)
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const at = i * width + j
      best[at] = a[a0 + i] === b[b0 + j] ? best[at + width + 1] + 1 : Math.max(best[at + width], best[at + 1])
    }
  }
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[a0 + i] === b[b0 + j]) out[b0 + j++] = a0 + i++
    else if (best[(i + 1) * width + j] >= best[i * width + j + 1]) i++
    else j++
  }
}

/** Pairs of positions of items found once on each side, in an order both sides share. */
function anchors(a, b, a0, a1, b0, b1) {
  const seen = new Map()
  for (let i = a0; i < a1; i++) seen.set(a[i], seen.has(a[i]) ? null : { i, j: -1 })
  for (let j = b0; j < b1; j++) {
    const hit = seen.get(b[j])
    if (hit) hit.j = hit.j === -1 ? j : -2
  }
  const tails = []
  for (const hit of seen.values()) {
    if (!hit || hit.j < 0) continue
    let low = 0
    let high = tails.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (tails[mid].j < hit.j) low = mid + 1
      else high = mid
    }
    hit.before = tails[low - 1]
    tails[low] = hit
  }
  const chain = []
  for (let hit = tails.at(-1); hit; hit = hit.before) chain.push(hit)
  return chain.reverse()
}

function match(a, b, a0, a1, b0, b1, out) {
  while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) out[b0++] = a0++
  while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) out[--b1] = --a1
  if (a0 === a1 || b0 === b1) return
  if ((a1 - a0) * (b1 - b0) <= TABLE_CELLS) {
    matchByTable(a, b, a0, a1, b0, b1, out)
    return
  }
  // Too large for a table: cut it at the items that can only match one way. With none, it counts as rewritten.
  const chain = anchors(a, b, a0, a1, b0, b1)
  for (const { i, j } of chain) {
    out[j] = i
    match(a, b, a0, i, b0, j, out)
    a0 = i + 1
    b0 = j + 1
  }
  if (chain.length) match(a, b, a0, a1, b0, b1, out)
}

/** For each item of b, the position of the same item in a, or -1. Positions only grow. */
export function matchItems(a, b) {
  const out = new Array(b.length).fill(-1)
  match(a, b, 0, a.length, 0, b.length, out)
  return out
}

const MAX_PAIRINGS = 4000
const ALIKE = 0.3

function likeness(a, b) {
  if (!a.size || !b.size) return 0
  let common = 0
  for (const word of a) if (b.has(word)) common++
  return (2 * common) / (a.size + b.size)
}

/**
 * Which old block became which new one, in a stretch where all changed: for each new one the position of its old one, or -1.
 * Items are { kind, name, text }; only one kind pairs with itself. The pairs that share most words win, in order.
 */
export function pairBlocks(olds, news) {
  const out = new Array(news.length).fill(-1)
  if (olds.length * news.length > MAX_PAIRINGS) {
    let i = 0
    news.forEach((item, j) => {
      if (olds[i]?.kind === item.kind) out[j] = i++
    })
    return out
  }
  const bag = ({ text }) => new Set(text.match(/\S+/g))
  const oldBags = olds.map(bag)
  const newBags = news.map(bag)
  const score = (i, j) => {
    if (olds[i].kind !== news[j].kind || olds[i].name !== news[j].name) return 0
    if (olds[i].name !== undefined) return 1
    const like = likeness(oldBags[i], newBags[j])
    return like < ALIKE ? 0 : like
  }
  const width = news.length + 1
  const best = new Float64Array((olds.length + 1) * width)
  for (let i = olds.length - 1; i >= 0; i--) {
    for (let j = news.length - 1; j >= 0; j--) {
      const own = score(i, j)
      const at = i * width + j
      best[at] = Math.max(best[at + width], best[at + 1], own ? own + best[at + width + 1] : 0)
    }
  }
  for (let i = 0, j = 0; i < olds.length && j < news.length;) {
    const at = i * width + j
    if (best[at] === best[at + width]) i++
    else if (best[at] === best[at + 1]) j++
    else out[j++] = i++
  }
  return out
}

/**
 * Words of the new text with the time each one came: kept words keep theirs, new ones get `now`.
 * `gone` lists the removed runs as { at, text }, `at` being a position in the new words.
 */
export function mergeWords(old, text, now) {
  const next = words(text)
  const from = matchItems(old.map((w) => w.text), next)
  const merged = next.map((word, j) => ({ text: word, born: from[j] < 0 ? now : old[from[j]].born }))
  // A space between two new words is part of the new text.
  for (let j = 1; j < merged.length - 1; j++) {
    if (!merged[j].text.trim() && merged[j - 1].born === now && merged[j + 1].born === now) merged[j].born = now
  }
  const gone = []
  let i = 0
  const skipTo = (end, at) => {
    const run = old.slice(i, end).map((w) => w.text).join('')
    if (run.trim()) gone.push({ at, text: run })
  }
  from.forEach((source, j) => {
    if (source < 0) return
    skipTo(source, j)
    i = source + 1
  })
  skipTo(old.length, next.length)
  const kept = from.filter((source, j) => source >= 0 && next[j].trim()).length
  return { words: merged, gone, kept }
}
