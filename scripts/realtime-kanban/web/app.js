/* global document, window, CSSStyleSheet, EventSource, ResizeObserver, requestAnimationFrame */

import { admit, allOn, blockerCards, blockerProjects, createColours, createSwitches, firstBlocker, isOn, noneOn, toggleAll, toggleProject, steadyOf } from './logic.js'
import { createHalos } from './halo.js'
import { createTips } from './tips.js'
import { createViewer } from './viewer.js'

const GLIDE_MS = 700
const SLIDE_MS = 420
const GLOW_MS = 2200
// Between two updates of the board, once the cards of the first have landed. What comes meanwhile is shown as one.
const PAUSE_MS = 300
// In pixels; no card is lower. With it the first screen of a new board is found without measuring one.
const LOWEST_CARD = 140
// A card pushed again near its landing still needs a visible stretch to travel.
const RETARGET_MIN_MS = 260
const MAX_ANIMATED = 60
const NEAR_PX = 240
const LAST_MOVES = 3
const KEPT_MOVES = 300
const BLOCKED = 'blocked'
const NO_COLUMN = Symbol('no column')
// Not steps of the pipeline: they stand off the drawn line.
const SIDINGS = new Set(['blocked', 'failed', 'superseded', 'refused', 'completed', 'cancelled'])
const SOFT = 'cubic-bezier(0.45, 0.05, 0.2, 1)'
// Leaves at speed: a card caught in mid-air must not seem to stop first.
const SETTLE = 'cubic-bezier(0.2, 0.7, 0.2, 1)'

const byId = (id) => document.getElementById(id)
const root = document.documentElement
const board = byId('board')
const ghosts = byId('ghosts')
const movesList = byId('moves')
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
// With #still at the end of the address the halos stand still, and all else moves as ever (TRDD-DNFV62OL): Herdr shows the page over
// its own window, where a pulse that never rests would keep a large view busy. Each card keeps its halo.
const steady = steadyOf(calm, window.location)

/** What the helper last said: k -> card. The page is patched towards it once per frame. */
const model = new Map()
/** Every card of the model with its element: k -> { el, parts, lane, card, rank, movedAt, shown }. `shown` is false for a filtered one. */
const views = new Map()
const viewOf = new WeakMap()
/** Card id -> the cards of the model with that id: projects and scopes may share one. */
const byCardId = new Map()
const lanes = new Map()
const dirty = new Set()
/** Cards now travelling: el -> { anims, until, flying }. */
const travelling = new Map()
const glows = new WeakMap()
const colourOf = createColours()
const switches = createSwitches()
/** The entries of the switchboard: project key -> { el, toggle, name, count }. */
const entries = new Map()

let instances = []
let shownColumns = null
let everReported = false
/** The timer of the next update while the board rests, or true once its frame is asked for. */
let scheduled = null
let restUntil = 0
let moveRank = 0
/** The lanes of a new board whose cards below the first screen are still to come: { list, els }. */
let below = []
/** Newest first: { card, from, to, el }; more than are shown, so a filter still finds some. */
let moves = []
/** The cards selected by a click, and the elements coloured as their blockers. */
const picked = new Set()
let alarmed = new Set()

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const when = (ms) => (ms ? DATE.format(ms) : 'unknown')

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

// Sorted, so the same set of projects gets the same colours on every load.
function assignColours(keys) {
  for (const key of [...keys].sort()) colourOf(key)
}

/** One rule for each colour, shared by all that have it. As a value of its own on each card it took Safari twice the time to show a large board. */
const colourRules = new CSSStyleSheet()
document.adoptedStyleSheets.push(colourRules)
const colourNames = new Set()
const colourNameOf = new WeakMap()

function paint(el, project) {
  const { hue, tone } = colourOf(project.key)
  const name = `colour-${hue}-${tone}`
  if (!colourNames.has(name)) {
    colourNames.add(name)
    colourRules.insertRule(`.${name} { --hue: ${hue}; --tone: ${tone}; }`)
  }
  const old = colourNameOf.get(el)
  if (old) el.classList.remove(old)
  el.classList.add(name)
  colourNameOf.set(el, name)
}

// ---- lanes and cards ----

function buildLane(column) {
  const none = column === NO_COLUMN
  const name = none ? 'No column' : readable(column)
  const el = make('section', none || SIDINGS.has(column) ? 'lane siding' : 'lane')
  if (column === BLOCKED) el.classList.add('alarm')
  if (!none) el.dataset.column = column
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

function buildEye() {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const line = document.createElementNS(ns, 'path')
  line.setAttribute('d', 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z')
  svg.append(line)
  const eye = make('button', 'eye')
  eye.type = 'button'
  eye.append(svg)
  return eye
}

// Built once and cloned: thousands of cards are made in one go.
const pattern = (() => {
  const el = make('li', 'card')
  const first = make('div', 'line first')
  // Not a <button>: the text of one cannot be selected everywhere.
  const id = make('span', 'id')
  id.setAttribute('role', 'button')
  id.setAttribute('aria-pressed', 'false')
  id.tabIndex = 0
  first.append(id, buildEye())
  const kind = make('div', 'line')
  kind.append(make('span', 'scope'), make('span', 'type'))
  const dates = make('div', 'dates')
  dates.append(make('span', 'created', 'Created '), make('time', 'created'), make('span', 'updated', 'Updated '), make('time', 'updated'))
  el.append(first, kind, make('p', 'title'), make('p', 'name'), dates)
  return el
})()

function buildCard() {
  const el = pattern.cloneNode(true)
  const [first, kind, title, name, dates] = el.children
  const [id, eye] = first.children
  const [scope, type] = kind.children
  const parts = { id, type, eye, title, name, scope, created: dates.children[1], updated: dates.children[3], extra: null }
  return { el, parts, lane: null, card: null, rank: 0, movedAt: 0, shown: false }
}

const findCards = (id) => [...(byCardId.get(id) ?? [])]

// Lines few cards need: what is wrong with a damaged header, the blocker, or a column the board does not know.
function extraText(card) {
  if (card.damaged) return ['damaged', 'Damaged: ', card.damaged]
  const lane = laneKey(card.column)
  if (lane === NO_COLUMN && card.column) return ['raw', 'Column ', card.column]
  const blocker = lane === BLOCKED ? firstBlocker(card, findCards) : ''
  return blocker ? ['blocker', 'Blocked by ', blocker] : null
}

function fillExtra(view, card) {
  const { parts } = view
  const extra = extraText(card)
  const text = extra ? extra[1] + extra[2] : ''
  if ((parts.extra?.textContent ?? '') === text) return
  parts.extra?.remove()
  parts.extra = null
  if (!extra) return
  parts.extra = make('p', extra[0], extra[1])
  parts.extra.append(make('span', 'id', extra[2]))
  parts.name.before(parts.extra)
}

function setTime(el, ms) {
  setText(el, when(ms))
  if (ms) el.dateTime = new Date(ms).toISOString()
}

function fillCard(view, card) {
  const { parts, el, card: old } = view
  if (!old || old.id !== card.id) {
    setText(parts.id, card.id)
    parts.eye.setAttribute('aria-label', `View ${card.id}`)
  }
  setText(parts.type, card.taskType || '')
  setText(parts.title, card.title || 'Untitled')
  setText(parts.name, card.project.name)
  if (old?.scope !== card.scope) {
    setText(parts.scope, `${card.scope} scope`)
    parts.scope.className = `scope scope-${card.scope}`
  }
  if (old?.created !== card.created) setTime(parts.created, card.created)
  setTime(parts.updated, card.updated || card.changed)
  fillExtra(view, card)
  if (old?.project.key !== card.project.key) paint(el, card.project)
  view.card = card
}

function addView(card) {
  const view = buildCard()
  view.lane = laneKey(card.column)
  fillCard(view, card)
  views.set(card.k, view)
  viewOf.set(view.el, view)
  return view
}

// Moved cards first, the latest on top; then the newest, then by id.
function compare(a, b) {
  if (a.rank !== b.rank) return b.rank - a.rank
  const older = (b.card.created || 0) - (a.card.created || 0)
  if (older) return older
  if (a.card.id !== b.card.id) return a.card.id < b.card.id ? -1 : 1
  return a.card.k < b.card.k ? -1 : 1
}

/** Puts the arriving cards of a lane in their places: one sort and one walk, however many they are. */
function settle(lane, arriving) {
  const { list } = lanes.get(lane)
  const all = [...list.children].map((el) => viewOf.get(el)).concat(arriving).sort(compare)
  let at = list.firstElementChild
  for (const { el } of all) {
    if (el === at) at = at.nextElementSibling
    else list.insertBefore(el, at)
  }
}

function sameCard(a, b) {
  return a.changed === b.changed && a.updated === b.updated && String(a.blockers) === String(b.blockers) && a.column === b.column && a.title === b.title && a.taskType === b.taskType && a.created === b.created &&
    a.id === b.id && a.scope === b.scope && a.project.key === b.project.key && a.project.name === b.project.name && a.project.repo === b.project.repo
}

function tickCounts(animated) {
  const sizes = new Map()
  for (const view of views.values()) if (view.shown) sizes.set(view.lane, (sizes.get(view.lane) ?? 0) + 1)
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

/** Dragging over a text selects it, to copy it: that is not a click. */
function selecting(el) {
  const selection = window.getSelection()
  return !selection.isCollapsed && selection.containsNode(el, true)
}

/** Whether a key pushes the control it is pressed on, as on a button; the page then does not scroll. */
function pressed(event) {
  if (event.key !== 'Enter' && event.key !== ' ') return false
  event.preventDefault()
  return !event.repeat
}

function buildEntry(key) {
  const el = make('li')
  const toggle = make('span', key === null ? 'project all' : 'project')
  toggle.setAttribute('role', 'switch')
  toggle.tabIndex = 0
  const name = make('strong')
  const count = make('span')
  toggle.append(name, ' ', count)
  el.append(toggle)
  const flip = () => {
    if (key === null) toggleAll(switches)
    else toggleProject(switches, key)
    refilter()
  }
  toggle.addEventListener('click', () => {
    if (!selecting(toggle)) flip()
  })
  toggle.addEventListener('keydown', (event) => {
    if (pressed(event)) flip()
  })
  return { el, toggle, name, count }
}

/** The projects of the sessions and of the cards: the global cards have no session. */
function listProjects() {
  const groups = new Map()
  const group = (project) => {
    if (!groups.has(project.key)) groups.set(project.key, { project, sessions: 0, cards: 0 })
    return groups.get(project.key)
  }
  for (const { project } of instances) group(project).sessions++
  // Counted on the board: two sessions of one project report the same cards.
  for (const card of model.values()) group(card.project).cards++
  return groups
}

// Patched entry by entry: a rebuilt list would drop the focus and a selection at each event.
function renderProjects(groups) {
  const list = byId('projects')
  if (instances.length) everReported = true
  const text = everReported ? 'No Claude session is running now.' : 'No running Claude session has reported yet.'
  const none = byId('no-session')
  none.hidden = instances.length > 0
  setText(none, text)

  const sorted = [...groups.values()].sort((a, b) => a.project.name.localeCompare(b.project.name) || (a.project.key < b.project.key ? -1 : 1))
  const rows = sorted.map(({ project, sessions, cards }) => ({ key: project.key, project, on: isOn(switches, project.key), count: `${sessions > 1 ? `${sessions} sessions, ` : ''}${plural(cards, 'card')}` }))
  if (rows.length) rows.unshift({ key: null, project: { name: 'All' }, on: allOn(switches), count: plural(model.size, 'card') })
  const keys = new Set(rows.map((row) => row.key))
  for (const [key, { el }] of entries) {
    if (keys.has(key)) continue
    el.remove()
    entries.delete(key)
  }
  let at = list.firstElementChild
  for (const { key, project, on, count } of rows) {
    let entry = entries.get(key)
    if (!entry) {
      entry = buildEntry(key)
      if (key !== null) paint(entry.toggle, project)
      entries.set(key, entry)
    }
    setText(entry.name, project.name)
    setText(entry.count, count)
    if (entry.toggle.getAttribute('aria-checked') !== String(on)) entry.toggle.setAttribute('aria-checked', String(on))
    if (entry.el === at) at = at.nextElementSibling
    else list.insertBefore(entry.el, at)
  }
  byId('nothing').hidden = !noneOn(switches)
}

function moveItem({ card, from, to }) {
  const item = make('li')
  item.append(make('span', 'id', card.id), ' ', make('span', 'path', `${from} \u2192 ${to}`), ' ', make('span', 'what', card.title || 'Untitled'))
  paint(item, card.project)
  return item
}

function renderMoves() {
  const wanted = moves.filter(({ card }) => isOn(switches, card.project.key)).slice(0, LAST_MOVES)
  const kept = new Set(wanted.map((move) => move.el).filter(Boolean))
  if (!wanted.length) {
    const text = moves.length ? 'No card of the selected projects has moved since this page opened.' : 'No card has moved since this page opened.'
    if (movesList.textContent !== text) movesList.replaceChildren(make('li', 'none', text))
    return
  }
  if (kept.size === wanted.length && movesList.children.length === kept.size) return
  for (const el of [...movesList.children]) if (!kept.has(el)) el.remove()
  // Only new lines are inserted: the live region then reads those alone.
  let at = movesList.firstElementChild
  for (const move of wanted) {
    move.el ??= moveItem(move)
    if (move.el === at) at = at.nextElementSibling
    else movesList.insertBefore(move.el, at)
  }
  // Never shrinks back: a header that changes height would shake the whole board.
  movesList.style.minHeight = `${movesList.offsetHeight}px`
}

function setStatus(live) {
  root.classList.toggle('is-live', live)
  root.classList.toggle('is-lost', !live)
  const status = byId('status')
  if (live) setText(status, 'Live')
  else if (!status.querySelector('.command')) {
    status.replaceChildren('This page is offline. ', make('span', 'command', '/show-realtime-kanban'), ' brings it back.')
  }
}

function blip() {
  if (calm.matches) return
  byId('dot').animate({ opacity: [0.55, 0], transform: ['scale(0.6)', 'scale(1.5)'] }, { duration: 700, easing: 'ease-out', pseudoElement: '::after' })
}

// ---- motion ----

// offsetLeft and offsetTop ignore transforms: they say where the card lives, not where it is seen.
// They count from the lane, which is positioned.
function home(el) {
  const lane = el.offsetParent
  return { x: lane.offsetLeft + el.offsetLeft, y: lane.offsetTop + el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }
}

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
  // First: the class makes the pseudo-element that is animated.
  el.classList.add('lit')
  const anim = el.animate(
    [{ opacity: 0 }, { opacity: 0.85, offset: Math.max(delay, 120) / duration, easing: 'ease-in' }, { opacity: 0 }],
    { duration, pseudoElement: '::after' },
  )
  glows.set(el, anim)
  anim.onfinish = () => {
    if (glows.get(el) === anim) el.classList.remove('lit')
  }
}

function glide(el, from, to) {
  const airborne = travelling.get(el)?.flying === true
  halt(el)
  el.classList.add('flying')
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
  el.classList.toggle('flying', flying)
  const anims = [el.animate([offsetFrom(from, to), AT_HOME], { duration, easing: SETTLE })]
  if (flying) anims.push(el.animate({ opacity: [1, 0] }, { duration, pseudoElement: '::before' }))
  travel(el, anims, duration, flying)
}

function appear(el) {
  const anim = el.animate({ transform: ['scale(0.86)', 'none'], opacity: [0, 1] }, { duration: SLIDE_MS, easing: SETTLE })
  travel(el, [anim], SLIDE_MS, false)
}

// The copy fades, so the element is free to come back when its project is switched on again.
function vanish(source, from) {
  const el = source.cloneNode(true)
  Object.assign(el.style, { left: `${from.x}px`, top: `${from.y}px`, width: `${from.w}px` })
  ghosts.append(el)
  const fade = el.animate({ transform: [`scale(${from.scale})`, 'scale(0.94)'], opacity: [from.opacity, 0] }, { duration: 360, easing: 'ease-out', fill: 'forwards' })
  fade.onfinish = () => el.remove()
}

// ---- one patch per frame ----

/** Asks for an update: at once after a quiet time or for the reader's own click, else when the pause is over. */
function schedule(now = false) {
  if (scheduled === true || (scheduled && !now)) return
  clearTimeout(scheduled)
  const frame = () => {
    scheduled = true
    requestAnimationFrame(flush)
  }
  const wait = restUntil - performance.now()
  if (now || wait <= 0) frame()
  else scheduled = setTimeout(frame, wait)
}

function plan() {
  const work = { moved: [], arriving: [], fresh: new Set(), leaving: [], changed: [], lanes: new Set() }
  for (const k of dirty) {
    const card = model.get(k)
    let view = views.get(k)
    if (!card) {
      if (!view) continue
      views.delete(k)
      picked.delete(k)
      halos.drop(view.el)
      if (view.shown) {
        work.leaving.push({ view })
        work.lanes.add(view.lane)
      }
      continue
    }
    const isNew = !view
    if (isNew) view = addView(card)
    const lane = laneKey(card.column)
    const from = view.lane
    if (from !== lane) {
      moves.unshift({ card, from: lanes.get(from).name, to: lanes.get(lane).name, el: null })
      view.rank = ++moveRank
      view.movedAt = Date.now()
    }
    const step = { view, card, lane }
    const wanted = isOn(switches, card.project.key)
    if (view.shown) work.lanes.add(from)
    if (wanted) work.lanes.add(lane)
    if (isNew && wanted) work.fresh.add(view.el)
    if (!wanted && !view.shown) take(step)
    else if (!wanted) work.leaving.push(step)
    else if (!view.shown) work.arriving.push(step)
    else if (from !== lane) work.moved.push(step)
    else work.changed.push(step)
  }
  moves.length = Math.min(moves.length, KEPT_MOVES)
  dirty.clear()
  return work
}

/** Gives the view its new card, wherever it is. */
function take({ view, card, lane }) {
  if (!card) return
  view.lane = lane
  fillCard(view, card)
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

function patch(work) {
  const focused = document.activeElement
  const arriving = new Map()
  for (const step of work.leaving) {
    halt(step.view.el)
    step.view.el.remove()
    step.view.shown = false
    take(step)
  }
  for (const step of work.changed) {
    if (step.view.card.created !== step.card.created) arriving.set(step.lane, arriving.get(step.lane) ?? [])
    take(step)
  }
  for (const step of [...work.moved, ...work.arriving]) {
    // Out of its old lane first: that lane may be settled before the new one.
    if (step.view.shown) step.view.el.remove()
    step.view.shown = true
    take(step)
    if (!arriving.has(step.lane)) arriving.set(step.lane, [])
    arriving.get(step.lane).push(step.view)
  }
  for (const [lane, list] of arriving) settle(lane, list)
  if (focused !== document.activeElement && focused?.isConnected) focused.focus({ preventScroll: true })
}

// A blocker that is done, or new, changes the line of the cards it blocks.
function refreshBlocked() {
  for (const [k, view] of views) {
    if (view.lane !== BLOCKED || dirty.has(k) || !model.has(k)) continue
    const text = extraText(model.get(k))
    if ((view.parts.extra?.textContent ?? '') !== (text ? text[1] + text[2] : '')) dirty.add(k)
  }
}

function flush() {
  scheduled = null
  if (!shownColumns) return
  addBelow(true)
  const groups = listProjects()
  assignColours(groups.keys())
  admit(switches, groups.keys())
  refreshBlocked()
  const work = plan()
  renderProjects(groups)
  // Before any card is measured: a line that wraps can move the board.
  renderMoves()
  if (work.lanes.size) {
    move(work)
    blip()
    restUntil = performance.now() + (travelling.size ? GLIDE_MS : 0) + PAUSE_MS
  }
  halos.refresh()
  if (picked.size || alarmed.size) alarm()
  tips.check()
  if (viewer.key()) viewer.sync(model.get(viewer.key()))
}

function move(work) {
  const crowd = work.moved.length + work.arriving.length + work.leaving.length > MAX_ANIMATED
  const moved = new Set(work.moved.map(({ view }) => view.el))
  if (crowd || calm.matches) {
    // A trip begun before the crowd came would end in the wrong place.
    haltAll()
    patch(work)
    tickCounts(false)
    const near = nearViewport()
    const lit = [...moved, ...work.fresh].filter((el) => near(home(el)))
    for (const el of lit) glow(el, 0)
    return
  }

  const before = measure(work)
  patch(work)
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
  for (const { view } of work.leaving) {
    const from = before.get(view.el).seen
    if (near(from)) vanish(view.el, from)
  }
}

/** After a switch was turned: only the cards whose project changed side are looked at. */
function refilter() {
  for (const [k, view] of views) if (view.shown !== isOn(switches, view.card.project.key)) dirty.add(k)
  renderMoves()
  schedule(true)
}

/** Runs the work once, after the page was drawn. A hidden page draws nothing, so there it runs when the page is looked at. */
function afterDrawing(work) {
  const drawn = () => setTimeout(work)
  requestAnimationFrame(drawn)
}

/** Adds the cards below the first screen: a lane at a time, so that the page answers in between, or all, before cards are moved or measured. */
function addBelow(all = false) {
  for (const { list, els } of below.splice(0, all ? below.length : 1)) list.append(...els)
  if (below.length) setTimeout(addBelow)
}

function firstPaint(data) {
  haltAll()
  halos.clear()
  views.clear()
  model.clear()
  byCardId.clear()
  dirty.clear()
  picked.clear()
  buildLanes(data.columns)
  for (const card of data.cards) keep(card)
  const groups = listProjects()
  assignColours(groups.keys())
  admit(switches, groups.keys())
  const byLane = new Map()
  for (const card of model.values()) {
    const view = addView(card)
    if (!isOn(switches, card.project.key)) continue
    view.shown = true
    if (!byLane.has(view.lane)) byLane.set(view.lane, [])
    byLane.get(view.lane).push(view)
  }
  below = []
  const screen = Math.ceil(window.innerHeight / LOWEST_CARD)
  for (const [lane, list] of byLane) {
    const els = list.sort(compare).map((view) => view.el)
    lanes.get(lane).list.append(...els.slice(0, screen))
    if (els.length > screen) below.push({ list: lanes.get(lane).list, els: els.slice(screen) })
  }
  afterDrawing(addBelow)
  tickCounts(false)
  renderProjects(groups)
  renderMoves()
  halos.refresh()
  if (viewer.key()) viewer.sync(model.get(viewer.key()))
}

// ---- the halo of recent changes ----

const halos = createHalos({ calm: steady, make, recent: () => [...views.values()].filter((view) => view.shown).map((view) => ({ el: view.el, at: Math.max(view.card.changed || 0, view.movedAt) })) })

// ---- the reader ----

const viewer = createViewer({ dialog: byId('viewer'), calm, make, dress: paint, readable, when })

// ---- selection ----

const tips = createTips(make)

/** Colours the blockers of all selected cards of the Blocked column, among the cards shown. */
function alarm() {
  const next = new Set()
  const add = (card) => {
    const view = views.get(card.k)
    if (view?.shown) next.add(view.el)
  }
  const projects = new Map([...model.values()].map(({ project }) => [project.key, project]))
  const whole = new Set()
  for (const k of picked) {
    const view = views.get(k)
    if (!view.shown || view.lane !== BLOCKED) continue
    for (const ref of view.card.blockers) {
      const cards = blockerCards(view.card, ref, findCards)
      cards.forEach(add)
      if (!cards.length) for (const key of blockerProjects(ref, projects.values())) whole.add(key)
    }
  }
  if (whole.size) for (const card of model.values()) if (whole.has(card.project.key)) add(card)
  for (const el of alarmed) if (!next.has(el)) el.classList.remove('blocking')
  for (const el of next) el.classList.add('blocking')
  alarmed = next
}

function pick(view, on) {
  if (on) picked.add(view.card.k)
  else picked.delete(view.card.k)
  view.el.classList.toggle('picked', on)
  view.parts.id.setAttribute('aria-pressed', String(on))
}

function flipCard(view) {
  pick(view, !picked.has(view.card.k))
  alarm()
}

board.addEventListener('click', (event) => {
  const el = event.target.closest('.card')
  if (!el) return
  const view = viewOf.get(el)
  if (event.target.closest('.eye')) viewer.open(view.card)
  else if (!selecting(el)) flipCard(view)
})
board.addEventListener('keydown', (event) => {
  if (event.target.matches('.card .id') && pressed(event)) flipCard(viewOf.get(event.target.closest('.card')))
})
document.addEventListener('keydown', (event) => {
  // The first Escape closes the open card.
  if (event.key !== 'Escape' || viewer.key() || !picked.size) return
  for (const k of [...picked]) pick(views.get(k), false)
  alarm()
})

// ---- wire ----

// Taken out first, so the card that changed last is also handled last and lands on top.
function touch(k) {
  dirty.delete(k)
  dirty.add(k)
}

function keep(card) {
  forget(card.k)
  model.set(card.k, card)
  if (!byCardId.has(card.id)) byCardId.set(card.id, new Set())
  byCardId.get(card.id).add(card)
}

function forget(k) {
  const card = model.get(k)
  if (!card) return false
  byCardId.get(card.id).delete(card)
  if (!byCardId.get(card.id).size) byCardId.delete(card.id)
  return model.delete(k)
}

function upsertCard(card) {
  const old = model.get(card.k)
  if (old && sameCard(old, card)) return
  keep(card)
  touch(card.k)
}

function dropCard(k) {
  if (forget(k)) touch(k)
}

const source = new EventSource('/events')

function listen(name, handle) {
  source.addEventListener(name, (event) => {
    handle(JSON.parse(event.data))
    setStatus(true)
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
