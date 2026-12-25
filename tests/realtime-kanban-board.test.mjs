// TRDD-AFS5HTNJ: the script of the kanban page, run in Node on a stand-in for the browser: a tree of elements, and nothing that is laid out or
// drawn. It holds where each card stands while a new board is still being filled. How it looks and how fast it is takes a real browser.
/* global document */
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'

class El {
  constructor(tag) {
    Object.assign(this, { tag, nodes: [], parentNode: null, classes: new Set(), attributes: new Map(), dataset: {}, style: { setProperty() {} }, offsetParent: { offsetLeft: 0, offsetTop: 0 } })
    for (const name of ['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight']) this[name] = 0
  }
  get className() { return [...this.classes].join(' ') }
  set className(names) { this.classes = new Set(names.split(' ').filter(Boolean)) }
  get classList() {
    const { classes } = this
    return {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      toggle: (name, on = !classes.has(name)) => (on ? classes.add(name) : classes.delete(name)),
    }
  }
  get children() { return this.nodes.filter((node) => node instanceof El) }
  get firstElementChild() { return this.children[0] ?? null }
  get nextElementSibling() { return this.parentNode.children[this.parentNode.children.indexOf(this) + 1] ?? null }
  get isConnected() { return this === document.body || (this.parentNode?.isConnected ?? false) }
  get textContent() { return this.nodes.map((node) => node.textContent).join('') }
  set textContent(text) { this.replaceChildren(text) }
  insertBefore(node, before) {
    const child = node instanceof El ? node : { textContent: String(node), remove() {} }
    child.remove()
    const at = before ? this.nodes.indexOf(before) : this.nodes.length
    assert.notEqual(at, -1, 'the place to insert is not in this element')
    this.nodes.splice(at, 0, child)
    child.parentNode = this
  }
  append(...nodes) { for (const node of nodes) this.insertBefore(node, null) }
  before(node) { this.parentNode.insertBefore(node, this) }
  remove() {
    if (this.parentNode) this.parentNode.nodes = this.parentNode.nodes.filter((node) => node !== this)
    this.parentNode = null
  }
  replaceChildren(...nodes) {
    for (const node of this.children) node.remove()
    this.nodes = []
    this.append(...nodes)
  }
  cloneNode() {
    const copy = new El(this.tag)
    copy.className = this.className
    copy.attributes = new Map(this.attributes)
    for (const node of this.nodes) copy.append(node instanceof El ? node.cloneNode() : node.textContent)
    return copy
  }
  setAttribute(name, value) { this.attributes.set(name, value) }
  getAttribute(name) { return this.attributes.get(name) ?? null }
  querySelector() { return null }
  addEventListener() {}
  animate() { return { cancel() {}, effect: { getTiming: () => ({ duration: 1 }), setKeyframes() {}, updateTiming() {} } } }
}

const ALPHA = { key: 'p/alpha', name: 'alpha' }
const BETA = { key: 'p/beta', name: 'beta' }
const card = (n, column, project = ALPHA) => ({ k: `${project.key}/project/${n}`, id: `CARD${String(n).padStart(4, '0')}`, title: `card ${n}`, column, scope: 'project', taskType: 'feature', created: n * 1000, updated: 0, changed: 1, blockers: [], project })
const COLUMNS = ['backburner', 'dev', 'blocked', 'complete']

let frames, rules, tell, places

// The halos are looked after every few seconds; that must not keep the test alive.
const { setInterval } = globalThis
globalThis.setInterval = (...args) => setInterval(...args).unref()

/** Loads the page anew. `say` sends it an event of the helper, `frame` lets the browser draw, `lanes` is what stands in each lane. */
beforeEach(async () => {
  frames = []
  rules = []
  tell = new Map()
  places = new Map()
  const nothing = class { observe() {} unobserve() {} }
  const document = Object.assign(new El('#document'), { adoptedStyleSheets: [], body: new El('body'), documentElement: new El('html'), activeElement: null, createElement: (tag) => new El(tag), createElementNS: (_, tag) => new El(tag) })
  document.getElementById = (id) => {
    if (!places.has(id)) {
      places.set(id, new El('div'))
      document.body.append(places.get(id))
    }
    return places.get(id)
  }
  Object.assign(globalThis, {
    document,
    // Reduced motion: no card is measured on its way, which nothing here could answer.
    window: { matchMedia: () => ({ matches: true, addEventListener() {} }), addEventListener() {}, innerHeight: 700, innerWidth: 1200, scrollX: 0, scrollY: 0 },
    CSSStyleSheet: class { insertRule(rule) { rules.push(rule) } },
    EventSource: class { addEventListener(name, hear) { tell.set(name, hear) } },
    ResizeObserver: nothing,
    IntersectionObserver: nothing,
    requestAnimationFrame: (draw) => frames.push(draw),
  })
  await import(`../scripts/realtime-kanban/web/app.js?${Math.random()}`)
})

const say = (name, data) => tell.get(name)({ data: JSON.stringify(data) })
const frame = () => { for (const draw of frames.splice(0)) draw(0) }
const later = () => new Promise((done) => setTimeout(done, 20))
/** Until the page has done what it does in several steps: how long a step takes says how busy the machine is, not whether it works. */
async function until(ready) {
  for (const end = Date.now() + 30000; !ready() && Date.now() < end;) await later()
}
const lanes = () => Object.fromEntries(places.get('board').children.filter((lane) => lane.dataset.column).map((lane) => [lane.dataset.column, lane.children[1].children.map((el) => el.children[0].children[0].textContent)]))
const count = (column) => places.get('board').children.find((lane) => lane.dataset.column === column).children[0].children[1].textContent
const names = (...numbers) => numbers.map((n) => card(n).id)
const down = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => from - i)
const hello = (cards) => say('hello', { v: 1, columns: COLUMNS, instances: [{ id: 's', project: ALPHA, cards: cards.length }], cards })
// The odd cards in backburner, the even ones in dev.
const BOARD = Array.from({ length: 80 }, (_, i) => card(i + 1, i % 2 ? 'dev' : 'backburner'))
const [ODD, EVEN] = [1, 0].map((rest) => down(80, 1).filter((n) => n % 2 === rest))

test('a new board shows its first screen, with the whole numbers above, and then all its cards in their order', async () => {
  hello(BOARD)
  // 700 pixels hold five of the lowest cards.
  assert.deepEqual(lanes(), { backburner: names(...ODD.slice(0, 5)), dev: names(...EVEN.slice(0, 5)), blocked: [], complete: [] })
  assert.deepEqual([count('backburner'), count('dev')], ['40', '40'])
  await later()
  assert.equal(lanes().dev.length, 5, 'nothing is added before the first screen is drawn')
  frame()
  await until(() => lanes().backburner.length + lanes().dev.length === BOARD.length)
  assert.deepEqual(lanes(), { backburner: names(...ODD), dev: names(...EVEN), blocked: [], complete: [] })
})

test('changes that come while the board is still being filled leave every card in one place, and in order', async () => {
  hello(BOARD)
  // Below the first screen: one moves, one goes, one gets a blocker; and a new one comes.
  say('cards', { upsert: [card(3, 'dev'), { ...card(9, 'blocked'), blockers: ['CARD0004'] }, card(81, 'dev')], remove: [card(4).k] })
  frame()
  const moved = { backburner: names(...ODD.filter((n) => n !== 3 && n !== 9)), blocked: names(9), complete: [] }
  // The moved cards on top, the last one first; card 81 is the newest of the others.
  moved.dev = names(3, 81, ...EVEN.filter((n) => n !== 4))
  assert.deepEqual(lanes(), moved)
  await later()
  frame()
  await later()
  assert.deepEqual(lanes(), moved, 'what was still to be added is not added twice')
  assert.deepEqual(COLUMNS.map(count), ['38', '41', '1', '0'])
})

test('a project has one colour rule, which its cards share', () => {
  hello([card(1, 'dev'), card(2, 'dev'), card(3, 'dev', BETA)])
  const cards = places.get('board').children.flatMap((lane) => lane.children[1].children)
  const colours = Object.fromEntries(cards.map((el) => [el.children[0].children[0].textContent, [...el.classes].filter((name) => name.startsWith('colour-')).join()]))
  assert.equal(colours.CARD0001, colours.CARD0002)
  assert.notEqual(colours.CARD0001, colours.CARD0003)
  assert.deepEqual(rules.map((rule) => rule.slice(1).split(' ')[0]).sort(), [colours.CARD0001, colours.CARD0003].sort())
})
