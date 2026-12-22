/* global document, window, EventSource, ResizeObserver, requestAnimationFrame */

const GLIDE_MS = 700
const SLIDE_MS = 420
const GLOW_MS = 1500
// A card pushed again near its landing still needs a visible stretch to travel.
const RETARGET_MIN_MS = 260
const MAX_ANIMATED = 60
const NEAR_PX = 240
const LAST_MOVES = 3
const NO_COLUMN = Symbol('no column')
// Not steps of the pipeline: they stand off the drawn line.
const SIDINGS = new Set(['blocked', 'failed', 'superseded', 'refused', 'completed', 'cancelled'])
const SOFT = 'cubic-bezier(0.45, 0.05, 0.2, 1)'
// Leaves at speed: a card caught in mid-air must not seem to stop first.
const SETTLE = 'cubic-bezier(0.2, 0.7, 0.2, 1)'
const HUES = [250, 55, 155, 320, 200, 95, 285, 20, 130, 345, 225, 178]

const byId = (id) => document.getElementById(id)
const root = document.documentElement
const board = byId('board')
const ghosts = byId('ghosts')
const movesList = byId('moves')
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

/** What the helper last said: k -> card. The page is patched towards it once per frame. */
const model = new Map()
/** What is on the page: k -> { el, parts, lane, card, rank }. */
const views = new Map()
const viewOf = new WeakMap()
const lanes = new Map()
const dirty = new Set()
/** Cards now travelling: el -> { anims, until, flying }. */
const travelling = new Map()
const glows = new WeakMap()
const hues = new Map()

let instances = []
let shownColumns = null
let everReported = false
let scheduled = false
let moveRank = 0

function make(tag, className, text) {
  const el = document.createElement(tag)
  if (className) el.className = className
  if (text !== undefined) el.textContent = text
  return el
}

function setText(el, text) {
  if (el.textContent !== text) el.textContent = text
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function readable(column) {
  if (column === 'todo') return 'To do'
  const words = column.replaceAll('_', ' ').replace(/\bai\b/g, 'AI')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const laneKey = (column) => (lanes.has(column) ? column : NO_COLUMN)

// ---- colours ----

function hueOf(project) {
  const known = hues.get(project)
  if (known !== undefined) return known
  let hash = 0
  for (const ch of project) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
  const taken = new Set(hues.values())
  let hue = hash % 360
  for (let i = 0; i < HUES.length; i++) {
    const candidate = HUES[(hash + i) % HUES.length]
    if (!taken.has(candidate)) {
      hue = candidate
      break
    }
  }
  hues.set(project, hue)
  return hue
}

// Sorted, so the same set of projects gets the same colours on every load.
function assignHues() {
  const all = new Set(instances.map((i) => i.project.key))
  for (const card of model.values()) all.add(card.project.key)
  for (const project of [...all].sort()) hueOf(project)
}

const paint = (el, project) => el.style.setProperty('--hue', String(hueOf(project.key)))

// ---- lanes and cards ----

function buildLane(column) {
  const none = column === NO_COLUMN
  const name = none ? 'No column' : readable(column)
  const el = make('section', none || SIDINGS.has(column) ? 'lane siding' : 'lane')
  el.setAttribute('aria-label', name)
  const head = make('div', 'lane-head')
  const count = make('span', 'count', '0')
  head.append(make('h2', '', name), count)
  const list = make('ol', 'cards')
  el.append(head, list)
  board.append(el)
  lanes.set(column, { el, list, count, name, size: 0, none })
}

function buildLanes(columns) {
  lanes.clear()
  board.replaceChildren()
  for (const column of columns) buildLane(column)
  buildLane(NO_COLUMN)
  const last = columns.filter((c) => !SIDINGS.has(c)).at(-1)
  if (last !== undefined) lanes.get(last).el.classList.add('terminus')
}

function buildCard() {
  const el = make('li', 'card')
  const parts = {
    id: make('span', 'id'),
    type: make('span', 'type'),
    title: make('p', 'title'),
    name: make('span', 'name'),
    local: make('span', 'local', 'LOCAL'),
    raw: make('span', 'raw'),
  }
  const first = make('div', 'line')
  first.append(parts.id, parts.type)
  const last = make('div', 'line')
  last.append(parts.name, parts.local, parts.raw)
  el.append(first, parts.title, last)
  return { el, parts, lane: null, card: null, rank: 0 }
}

function fillCard(view, card) {
  const { parts, el } = view
  setText(parts.id, card.id)
  setText(parts.type, card.taskType || '')
  setText(parts.title, card.title || 'Untitled')
  setText(parts.name, card.project.name)
  parts.local.hidden = card.scope !== 'local'
  const unknown = Boolean(card.column) && laneKey(card.column) === NO_COLUMN
  parts.raw.hidden = !unknown
  setText(parts.raw, unknown ? `column: ${card.column}` : '')
  if (view.card?.project.key !== card.project.key) paint(el, card.project)
  view.card = card
}

function addView(card) {
  const view = buildCard()
  fillCard(view, card)
  views.set(card.k, view)
  viewOf.set(view.el, view)
  return view
}

// Moved cards first, the latest on top; then the newest, then by id.
function compare(a, b) {
  if (a.rank !== b.rank) return b.rank - a.rank
  const ca = a.card.created || ''
  const cb = b.card.created || ''
  if (ca !== cb) return ca < cb ? 1 : -1
  if (a.card.id !== b.card.id) return a.card.id < b.card.id ? -1 : 1
  return a.card.k < b.card.k ? -1 : 1
}

function place(view, lane) {
  const { list } = lanes.get(lane)
  let next = list.firstElementChild
  while (next && compare(viewOf.get(next), view) < 0) next = next.nextElementSibling
  list.insertBefore(view.el, next)
  view.lane = lane
}

function sameCard(a, b) {
  return a.column === b.column && a.title === b.title && a.taskType === b.taskType && a.created === b.created &&
    a.id === b.id && a.scope === b.scope && a.project.key === b.project.key && a.project.name === b.project.name
}

function tickCounts(animated) {
  const sizes = new Map()
  for (const view of views.values()) sizes.set(view.lane, (sizes.get(view.lane) ?? 0) + 1)
  for (const [column, lane] of lanes) {
    const size = sizes.get(column) ?? 0
    lane.el.classList.toggle('empty', size === 0)
    if (lane.none) lane.el.hidden = size === 0
    if (size === lane.size) continue
    const from = size > lane.size ? 9 : -9
    lane.size = size
    setText(lane.count, String(size))
    if (animated) lane.count.animate({ transform: [`translateY(${from}px)`, 'none'], opacity: [0, 1] }, { duration: 320, easing: SETTLE })
  }
}

// ---- header ----

function renderProjects() {
  const list = byId('projects')
  if (instances.length === 0) {
    const text = everReported ? 'No Claude session is running now.' : 'No running Claude session has reported yet.'
    if (list.textContent !== text) list.replaceChildren(make('li', 'none', text))
    return
  }
  everReported = true
  const groups = new Map()
  for (const { project } of instances) {
    const group = groups.get(project.key) ?? { project, sessions: 0, cards: 0 }
    group.sessions++
    groups.set(project.key, group)
  }
  // Counted on the board: two sessions of one project report the same cards.
  for (const card of model.values()) {
    const group = groups.get(card.project.key)
    if (group) group.cards++
  }
  const sorted = [...groups.values()].sort((a, b) => a.project.name.localeCompare(b.project.name) || (a.project.key < b.project.key ? -1 : 1))
  list.replaceChildren(...sorted.map(({ project, sessions, cards }) => {
    const item = make('li', 'project')
    item.append(make('strong', '', project.name), make('span', '', `${sessions > 1 ? `${sessions} sessions, ` : ''}${plural(cards, 'card')}`))
    paint(item, project)
    return item
  }))
}

function moveItem({ card, from, to }) {
  const item = make('li')
  item.append(make('span', 'id', card.id), ' ', make('span', 'path', `${from} \u2192 ${to}`), ' ', make('span', 'what', card.title || 'Untitled'))
  paint(item, card.project)
  return item
}

function renderMoves(fresh) {
  if (fresh.length === 0) {
    if (!movesList.firstChild) movesList.append(make('li', 'none', 'No card has moved since this page opened.'))
    return
  }
  movesList.querySelector('.none')?.remove()
  // Only new lines are inserted: the live region then reads those alone.
  movesList.prepend(...fresh.map(moveItem))
  while (movesList.children.length > LAST_MOVES) movesList.lastElementChild.remove()
  // Never shrinks back: a header that changes height would shake the whole board.
  movesList.style.minHeight = `${movesList.offsetHeight}px`
}

function setStatus(live) {
  root.classList.toggle('is-live', live)
  root.classList.toggle('is-lost', !live)
  const status = byId('status')
  if (live) setText(status, 'Live')
  else if (!status.querySelector('.command')) {
    status.replaceChildren('This page is offline. ', make('span', 'command', '/show-realtime-kanban'), ' opens a new one.')
  }
}

function blip() {
  if (calm.matches) return
  byId('dot').animate({ opacity: [0.55, 0], transform: ['scale(0.6)', 'scale(1.5)'] }, { duration: 700, easing: 'ease-out', pseudoElement: '::after' })
}

// ---- motion ----

// offsetLeft and offsetTop ignore transforms: they say where the card lives, not where it is seen.
const home = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight })

function seen(el, at) {
  if (!travelling.has(el)) return { ...at, scale: 1, opacity: 1 }
  const r = el.getBoundingClientRect()
  return {
    x: r.left + r.width / 2 + window.scrollX - at.w / 2,
    y: r.top + r.height / 2 + window.scrollY - at.h / 2,
    w: at.w,
    h: at.h,
    scale: r.width / at.w,
    opacity: Number(window.getComputedStyle(el).opacity),
  }
}

function nearViewport() {
  const left = window.scrollX - NEAR_PX
  const top = window.scrollY - NEAR_PX
  const right = window.scrollX + window.innerWidth + NEAR_PX
  const bottom = window.scrollY + window.innerHeight + NEAR_PX
  return (at) => at.x < right && at.x + at.w > left && at.y < bottom && at.y + at.h > top
}

const offsetFrom = (from, to) => ({
  transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.scale})`,
  opacity: from.opacity,
})
const AT_HOME = { transform: 'none', opacity: 1 }

function halt(el) {
  const trip = travelling.get(el)
  if (!trip) return
  for (const anim of trip.anims) anim.cancel()
  travelling.delete(el)
  el.classList.remove('flying')
}

function haltAll() {
  for (const el of [...travelling.keys()]) halt(el)
}

function travel(el, anims, duration, flying) {
  const trip = { anims, flying, until: performance.now() + duration }
  travelling.set(el, trip)
  el.classList.toggle('flying', flying)
  anims[0].onfinish = () => {
    if (travelling.get(el) === trip) halt(el)
  }
}

function glow(el, delay) {
  glows.get(el)?.cancel()
  const duration = delay + GLOW_MS
  const anim = el.animate(
    [{ opacity: 0 }, { opacity: 0.85, offset: Math.max(delay, 120) / duration, easing: 'ease-in' }, { opacity: 0 }],
    { duration, pseudoElement: '::after' },
  )
  glows.set(el, anim)
  el.classList.add('lit')
  anim.onfinish = () => {
    if (glows.get(el) === anim) el.classList.remove('lit')
  }
}

function glide(el, from, to) {
  const airborne = travelling.get(el)?.flying === true
  halt(el)
  const path = el.animate([offsetFrom(from, to), AT_HOME], { duration: GLIDE_MS, easing: airborne ? SETTLE : SOFT })
  // Added on top of the path, so the lift does not bend it.
  const lift = el.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.045)', offset: 0.25 }, { transform: 'scale(1.045)', offset: 0.6 }, { transform: 'scale(1)' }],
    { duration: GLIDE_MS, composite: 'add' },
  )
  const shadow = el.animate(
    [{ opacity: airborne ? 1 : 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }],
    { duration: GLIDE_MS, pseudoElement: '::before' },
  )
  travel(el, [path, lift, shadow], GLIDE_MS, true)
  glow(el, GLIDE_MS)
}

function slide(el, from, to) {
  const trip = travelling.get(el)
  const flying = trip?.flying === true
  const duration = flying ? Math.max(trip.until - performance.now(), RETARGET_MIN_MS) : SLIDE_MS
  halt(el)
  const anims = [el.animate([offsetFrom(from, to), AT_HOME], { duration, easing: SETTLE })]
  if (flying) anims.push(el.animate({ opacity: [1, 0] }, { duration, pseudoElement: '::before' }))
  travel(el, anims, duration, flying)
}

function appear(el) {
  const anim = el.animate({ transform: ['scale(0.86)', 'none'], opacity: [0, 1] }, { duration: SLIDE_MS, easing: SETTLE })
  travel(el, [anim], SLIDE_MS, false)
}

function vanish(el, from) {
  Object.assign(el.style, { left: `${from.x}px`, top: `${from.y}px`, width: `${from.w}px` })
  ghosts.append(el)
  const fade = el.animate({ transform: [`scale(${from.scale})`, 'scale(0.94)'], opacity: [from.opacity, 0] }, { duration: 360, easing: 'ease-out', fill: 'forwards' })
  fade.onfinish = () => el.remove()
}

// ---- one patch per frame ----

function schedule() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(flush)
}

function plan() {
  const work = { moved: [], added: [], removed: [], changed: [], lanes: new Set() }
  for (const k of dirty) {
    const card = model.get(k)
    const view = views.get(k)
    if (view) work.lanes.add(view.lane)
    if (!card) {
      if (view) work.removed.push(view)
      continue
    }
    const lane = laneKey(card.column)
    work.lanes.add(lane)
    if (!view) work.added.push(card)
    else if (view.lane === lane) work.changed.push({ view, card })
    else work.moved.push({ view, card, lane })
  }
  dirty.clear()
  return work
}

function measure(work) {
  const before = new Map()
  for (const lane of work.lanes) {
    for (const el of lanes.get(lane).list.children) {
      const at = home(el)
      before.set(el, { at, seen: seen(el, at) })
    }
  }
  return before
}

/** Brings the page to the model; returns the cards that moved and those that are new. */
function patch(work) {
  const moved = new Set()
  const added = []
  for (const view of work.removed) {
    halt(view.el)
    views.delete(view.card.k)
    view.el.remove()
  }
  for (const { view, card } of work.changed) fillCard(view, card)
  for (const { view, card, lane } of work.moved) {
    view.rank = ++moveRank
    fillCard(view, card)
    place(view, lane)
    moved.add(view.el)
  }
  for (const card of work.added) {
    const view = addView(card)
    place(view, laneKey(card.column))
    added.push(view.el)
  }
  return { moved, added }
}

function flush() {
  scheduled = false
  assignHues()
  const work = plan()
  renderProjects()
  // Before any card is measured: a line that wraps can move the board.
  renderMoves(work.moved.slice(-LAST_MOVES).reverse()
    .map(({ view, card, lane }) => ({ card, from: lanes.get(view.lane).name, to: lanes.get(lane).name })))
  if (work.lanes.size === 0) return

  const crowd = work.moved.length + work.added.length + work.removed.length > MAX_ANIMATED
  if (crowd || calm.matches) {
    // A trip begun before the crowd came would end in the wrong place.
    haltAll()
    const { moved, added } = patch(work)
    tickCounts(false)
    const near = nearViewport()
    const lit = [...moved, ...added].filter((el) => near(home(el)))
    for (const el of lit) glow(el, 0)
    return
  }

  const before = measure(work)
  const { moved } = patch(work)
  tickCounts(true)
  const after = new Map()
  for (const lane of work.lanes) {
    for (const el of lanes.get(lane).list.children) after.set(el, home(el))
  }

  const near = nearViewport()
  for (const [el, to] of after) {
    const old = before.get(el)
    if (!old) {
      if (near(to)) appear(el)
    } else if (moved.has(el) || old.at.x !== to.x || old.at.y !== to.y) {
      if (!near(old.seen) && !near(to)) halt(el)
      else if (moved.has(el)) glide(el, old.seen, to)
      else slide(el, old.seen, to)
    }
  }
  for (const { el } of work.removed) {
    const from = before.get(el).seen
    if (near(from)) vanish(el, from)
  }
}

function firstPaint(data) {
  haltAll()
  views.clear()
  model.clear()
  dirty.clear()
  for (const card of data.cards) model.set(card.k, card)
  assignHues()
  buildLanes(data.columns)
  const byLane = new Map()
  for (const card of model.values()) {
    const view = addView(card)
    view.lane = laneKey(card.column)
    if (!byLane.has(view.lane)) byLane.set(view.lane, [])
    byLane.get(view.lane).push(view)
  }
  for (const [lane, list] of byLane) lanes.get(lane).list.append(...list.sort(compare).map((view) => view.el))
  tickCounts(false)
  renderProjects()
  renderMoves([])
}

// ---- wire ----

// Taken out first, so the card that changed last is also handled last and lands on top.
function touch(k) {
  dirty.delete(k)
  dirty.add(k)
}

function upsertCard(card) {
  const old = model.get(card.k)
  if (old && sameCard(old, card)) return
  model.set(card.k, card)
  touch(card.k)
}

function dropCard(k) {
  if (model.delete(k)) touch(k)
}

const source = new EventSource('/events')

function listen(name, handle) {
  source.addEventListener(name, (event) => {
    handle(JSON.parse(event.data))
    setStatus(true)
    blip()
  })
}

listen('hello', (data) => {
  instances = data.instances
  const columns = data.columns.join()
  if (columns !== shownColumns) {
    shownColumns = columns
    firstPaint(data)
    return
  }
  const present = new Set(data.cards.map((card) => card.k))
  for (const k of [...model.keys()]) if (!present.has(k)) dropCard(k)
  for (const card of data.cards) upsertCard(card)
  schedule()
})

listen('cards', ({ upsert = [], remove = [] }) => {
  for (const k of remove) dropCard(k)
  for (const card of upsert) upsertCard(card)
  schedule()
})

listen('instances', (data) => {
  instances = data.instances
  schedule()
})

// Fired both while it retries and when it has given up after an HTTP error.
source.addEventListener('error', () => setStatus(false))

new ResizeObserver(() => root.style.setProperty('--top-h', `${byId('top').offsetHeight}px`)).observe(byId('top'))
window.addEventListener('resize', () => {
  movesList.style.minHeight = ''
})
