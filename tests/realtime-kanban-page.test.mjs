// TRDD-RT5X9GDC, TRDD-S8IIACTB: the live kanban page changes no card. Its controls are the project switches, the eye and
// the close button, and the links of a card's text. The page has no size limits: the document's own scrollbars are the
// only ones, but for the open card. Its policy (default-src 'none', script-src 'self', style-src 'self') also blocks
// inline code. WHY a static check: each of these breaks silently, and only on the screen of the person who is watching.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as logic from '../scripts/realtime-kanban/web/logic.js'
import { COLUMN_TIPS, tipFor } from '../scripts/realtime-kanban/web/tips.js'
import { colourCode, createRenderer, parseInline, parseMarkdown, plainText } from '../scripts/realtime-kanban/web/markdown.js'

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'realtime-kanban', 'web')
const SCRIPTS = ['app.js', 'glow.js', 'halo.js', 'logic.js', 'markdown.js', 'tips.js', 'viewer.js']
const read = (name) => fs.readFileSync(path.join(WEB, name), 'utf8')
const html = read('index.html')
const css = read('app.css')
const js = SCRIPTS.map(read).join('\n')

// ---- the files ----

test('the web folder holds the page and its known scripts only', () => {
  assert.deepEqual(fs.readdirSync(WEB).filter((f) => !f.startsWith('.')).sort(), ['app.css', ...SCRIPTS, 'index.html'].sort())
})

test('the only controls are the switches, the eye and the close button', () => {
  const tags = [...html.matchAll(/<([a-z][a-z0-9]*)/gi)].map((m) => m[1].toLowerCase())
  for (const m of js.matchAll(/(?:make|createElement)\(\s*'([^']+)'(?:,\s*'([^']*)')?/g)) tags.push(m[1] === 'button' ? `button.${m[2]}` : m[1])
  assert.ok(tags.includes('header') && tags.includes('section'), 'the tag scan found neither the markup nor the script tags')
  assert.deepEqual(tags.filter((t) => t.startsWith('button')).sort(), ['button.close', 'button.eye'])
  for (const tag of ['a', 'input', 'select', 'textarea', 'form', 'details', 'iframe']) assert.ok(!tags.includes(tag), `<${tag}> is not expected`)
  assert.doesNotMatch(html + js, /contenteditable|draggable|accesskey/i)
  // The page has one tooltip of its own (tips.js); a second one from the browser would cover it.
  assert.doesNotMatch(html, /\stitle\s*=/i)
  assert.doesNotMatch(js, /\bel\.title\s*=|setAttribute\(\s*'title'/)
})

test('the page asks for its events and for one card, and sends nothing', () => {
  assert.deepEqual([...js.matchAll(/new EventSource\(([^)]*)\)/g)].map((m) => m[1]), ["'/events'"])
  const calls = [...js.matchAll(/\bfetch\((.*)\)$/gm)].map((m) => m[1])
  assert.deepEqual(calls, ['`/card?k=${encodeURIComponent(card.k)}`'])
  assert.doesNotMatch(js, /XMLHttpRequest|sendBeacon|WebSocket|localStorage|\bmethod:/)
})

test('text reaches the page only as text', () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|setHTML|DOMParser|createContextualFragment/)
  assert.doesNotMatch(js, /\beval\b|new Function|setAttribute\(\s*'style'/)
})

test('no inline script, style or handler, and no asset from the network', () => {
  assert.doesNotMatch(html, /<style/i)
  assert.doesNotMatch(html, /\s(?:style|on[a-z]+)\s*=/i)
  for (const m of html.matchAll(/<script([^>]*)>([^<]*)<\/script>/gi)) {
    assert.match(m[1], /\ssrc="\/app\.js"/)
    assert.equal(m[2].trim(), '')
  }
  const refs = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]).sort()
  assert.deepEqual(refs, ['/app.css', '/app.js', 'data:,'])
  assert.doesNotMatch(css, /url\(|@import|@font-face/i)
  for (const m of js.matchAll(/^import .* from '([^']+)'$/gm)) assert.ok(SCRIPTS.includes(m[1].replace('./', '')), m[1])
})

test('the open card has the only inner scrollbar, and nothing is cut', () => {
  const scrollers = [...css.matchAll(/^([^{}\n]+)\{([^}]*)\}/gm)].filter((m) => /overflow(?:-[xy])?\s*:[^;]*(?:auto|scroll|hidden)/.test(m[2])).map((m) => m[1].trim())
  assert.deepEqual(scrollers, ['.viewer-scroll'])
  assert.doesNotMatch(css, /max-(?:height|width|block-size|inline-size)|line-clamp|text-overflow|clip-path/i)
  assert.doesNotMatch(js, /overflow|maxHeight|maxWidth/)
})

test('all text can be selected, and no layer above it catches the pointer', () => {
  const rules = [...css.matchAll(/([^{}]+)\{[^}]*user-select:\s*none/g)].map((m) => m[1].trim().split('\n').at(-1))
  assert.deepEqual(rules, ['.gone'])
  assert.match(css, /\.card\.flying::before, \.card\.lit::after \{[^}]*pointer-events: none/)
  assert.match(css, /\.halo \{[^}]*pointer-events: none/)
})

test('reduced motion is honoured and the last moves are announced', () => {
  assert.match(js, /prefers-reduced-motion: reduce/)
  assert.match(html, /id="moves"[^>]*aria-live="polite"/)
})

// ---- switchboard ----

const onKeys = (s) => [...s.present].filter((k) => logic.isOn(s, k)).join('')

test('switchboard: All goes off with one project, and turns all on or all off', () => {
  const s = logic.createSwitches()
  logic.admit(s, ['a', 'b', 'c'])
  assert.equal(onKeys(s), 'abc')
  assert.equal(logic.allOn(s), true)
  logic.toggleProject(s, 'b')
  assert.equal(onKeys(s), 'ac')
  assert.equal(logic.allOn(s), false)
  logic.toggleProject(s, 'b')
  assert.equal(logic.allOn(s), true, 'All is on again when every project is')
  logic.toggleAll(s)
  assert.equal(onKeys(s), '')
  assert.equal(logic.noneOn(s), true)
  logic.toggleProject(s, 'c')
  assert.equal(onKeys(s), 'c')
  logic.toggleAll(s)
  assert.equal(onKeys(s), 'abc')
})

test('switchboard: a new project is on only when All was, and one that returns is as it was left', () => {
  const s = logic.createSwitches()
  logic.admit(s, ['a'])
  logic.admit(s, ['a', 'b'])
  assert.equal(onKeys(s), 'ab')
  logic.toggleProject(s, 'a')
  logic.admit(s, ['a', 'b', 'c'])
  assert.equal(onKeys(s), 'b')
  logic.admit(s, ['b'])
  logic.admit(s, ['a', 'b'])
  assert.equal(onKeys(s), 'b')
})

test('24 projects get 24 colours, none of them the red of a blocked card', () => {
  const colourOf = logic.createColours()
  const seen = new Set(Array.from({ length: 24 }, (_, i) => JSON.stringify(colourOf(`project-${i}`))))
  assert.equal(seen.size, 24)
  for (const { hue } of logic.PALETTE) assert.ok(hue > 40 || hue < 10, `hue ${hue}`)
  assert.equal(colourOf('project-3'), colourOf('project-3'))
})

// ---- blockers ----

const P = { key: 'p', name: 'p' }
const Q = { key: 'q', name: 'q' }
const finder = (cards) => (id) => cards.filter((c) => c.id === id)

test('the blocker named is the oldest open one, of the same project first', () => {
  const cards = [
    { id: 'NEW', project: P, column: 'dev', created: 30 },
    { id: 'OLD', project: P, column: 'todo', created: 20 },
    { id: 'DONE', project: P, column: 'completed', created: 10 },
    { id: 'OLD', project: Q, column: 'todo', created: 1 },
    { id: 'FAR', project: Q, column: 'dev', created: 5 },
    { id: 'UNDATED', project: P, column: 'dev', created: 0 },
  ]
  const named = (...blockers) => logic.firstBlocker({ project: P, blockers }, finder(cards))
  assert.equal(named('NEW', 'OLD', 'DONE'), 'OLD')
  assert.equal(named('OLD', 'FAR'), 'FAR', 'another project counts when this one has no such card')
  assert.equal(named('UNDATED', 'NEW'), 'NEW', 'an unknown date is not the oldest')
  assert.equal(named('DONE'), 'DONE', 'none open: the first of the list')
  assert.equal(named('decision:user', 'NOWHERE'), 'decision:user')
  assert.equal(named(), '')
  for (const column of ['complete', 'completed', 'published', 'live', 'live_auditing', 'superseded', 'cancelled']) {
    assert.equal(logic.firstBlocker({ project: P, blockers: ['X', 'NEW'] }, finder([{ id: 'X', project: P, column, created: 1 }, cards[0]])), 'NEW', column)
  }
})

test('a blocker may be a card of another project, or a whole project by its repository or name', () => {
  const projects = [
    { key: 'v', name: 'CLAUDE-PLUGIN-VALIDATION', repo: 'emasoft/claude-plugins-validation' },
    { key: 'f', name: 'fastedit', repo: 'emasoft/fastedit' },
    { key: 'n', name: 'plain', repo: '' },
  ]
  const keys = (ref) => logic.blockerProjects(ref, projects.values()).join() // as the page asks: an iterator, good for one walk
  assert.equal(keys('gh:Emasoft/claude-plugins-validation#267'), 'v')
  assert.equal(keys('Emasoft/claude-plugins-validation#267 waits'), 'v')
  assert.equal(keys('Emasoft/fastedit'), 'f')
  assert.equal(keys('gh:someone/fastedit#1'), '', 'the repository of another owner is another project')
  assert.equal(keys('gh:someone/plain#1'), 'n', 'without a known repository the name decides')
  assert.equal(keys('FASTEDIT'), 'f')
  assert.equal(keys('gh:fastedit#19'), 'f')
  assert.equal(keys('gh:claude-plugins-validation#3'), 'v', 'the name of the repository, without its owner')
  assert.equal(keys('project:claude-plugin-validation'), 'v')
  for (const ref of ['decision:user', 'decision: user', 'NOWHERE1', '', 'gh:', 'a/b/c']) assert.equal(keys(ref), '', ref)
  const cards = [{ id: 'ABCD1234', project: projects[0] }, { id: 'ABCD1234', project: projects[1] }]
  assert.deepEqual(logic.blockerCards({ project: projects[2] }, 'fastedit:TRDD-ABCD1234', finder(cards)), [cards[1]])
  assert.deepEqual(logic.blockerCards({ project: projects[2] }, 'gh:claude-plugins-validation/ABCD1234#0', finder(cards)), [cards[0]])
  assert.deepEqual(logic.blockerCards({ project: projects[2] }, 'Emasoft/fastedit#1', finder(cards)), [])
})

// ---- tooltips ----

test('each column of the board has an explanation, and nothing else does', () => {
  const server = fs.readFileSync(path.join(WEB, '..', 'server.mjs'), 'utf8')
  const columns = [.../COLUMNS = \[([^\]]*)\]/.exec(server)[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
  assert.equal(columns.length, 27)
  assert.deepEqual(Object.keys(COLUMN_TIPS).sort(), columns.sort())
})

test('the innermost element that explains itself speaks', () => {
  const el = (own, parentElement) => ({ parentElement, matches: (selector) => selector === own })
  const card = el('.card', null)
  assert.equal(tipFor(el('.eye', card)).text, 'Opens the whole card to read.')
  assert.equal(tipFor(el('p', card)).el, card)
  assert.equal(tipFor(el('main', null)), null)
})

// ---- glow ----

test('the glow pulses and ends after three minutes', () => {
  const levels = logic.pulseLevels()
  assert.ok(levels[0] > levels[1] && levels[2] > levels[1])
  assert.equal(levels.at(-1), 0)
  assert.equal(logic.glowAt(logic.RECENT_MS), 0)
  assert.equal(logic.glowAt(-5000), logic.glowAt(0), 'a clock a little ahead is not a stronger glow')
})

// ---- halo ----

test('a halo shrinks, dims, slows down and turns purple with the time since the change, and ends after an hour', () => {
  const minutes = [0, 1, 3, 6, 12, 20, 30, 45, 59].map((m) => logic.haloAt(m * 60000))
  for (const [i, now] of minutes.entries()) {
    assert.ok(now.strength > 0 && now.strength <= 1)
    const before = minutes[i - 1]
    if (before) assert.ok(now.strength < before.strength && now.hue > before.hue && now.period > before.period && now.low > before.low, `step ${i}`)
  }
  assert.equal(minutes[0].strength, 1)
  assert.ok(minutes[0].hue < 200 && minutes.at(-1).hue > 300, 'from cyan to purple')
  assert.ok(minutes[3].strength > 0.45 && minutes[3].strength < 0.6, 'about a half after six minutes')
  assert.equal(logic.haloAt(logic.HALO_MS), null)
  assert.deepEqual(logic.haloAt(-5000), minutes[0], 'a clock a little ahead is not a stronger halo')
})

test('every card that changed within the hour has a halo, however many they are, and no other card has one', async () => {
  let look
  const watched = new Set()
  globalThis.IntersectionObserver = class {
    constructor(told) { look = told }
    observe(el) { watched.add(el) }
    unobserve(el) { watched.delete(el) }
  }
  const make = () => ({ style: { setProperty(name, value) { this[name] = value } }, remove() { this.gone = true }, runs: 0, animate() { this.runs++; return { effect: { getTiming: () => ({ duration: 1000 }), setKeyframes() {}, updateTiming() {} }, currentTime: 0, cancel: () => { this.runs-- } } } })
  const cards = Array.from({ length: 3000 }, (_, i) => ({ i, halo: null, classList: { add() {}, remove() {} }, append(halo) { this.halo = halo } }))
  const calm = { matches: false, addEventListener: (_, hear) => { calm.changed = hear } }
  let at = (i) => (i % 3 === 0 ? 0 : Date.now() - (i % 59) * 60000)
  try {
    const { createHalos } = await import('../scripts/realtime-kanban/web/halo.js')
    const halos = createHalos({ calm, make, recent: () => cards.map((el) => ({ el, at: at(el.i) })) })
    halos.refresh()
    assert.deepEqual(cards.filter((c) => c.halo).map((c) => c.i), cards.filter((c) => c.i % 3).map((c) => c.i))
    assert.equal(watched.size, 2000)
    // Out of sight a halo stands still; in sight each of them pulses, also when it is one of thousands.
    const lit = cards.filter((c) => c.halo)
    assert.ok(lit.every((c) => c.halo.runs === 0 && Number(c.halo.style['--strength']) > 0))
    look(lit.map((target) => ({ target, isIntersecting: true })))
    assert.ok(lit.every((c) => c.halo.runs === 1))
    look([{ target: lit[0], isIntersecting: false }])
    assert.equal(lit[0].halo.runs, 0)
    // The reader asks for calm while the page is open, and takes it back.
    calm.matches = true
    calm.changed()
    assert.ok(lit.every((c) => c.halo.runs === 0))
    calm.matches = false
    calm.changed()
    assert.deepEqual(lit.map((c) => c.halo.runs), lit.map((_, i) => (i ? 1 : 0)))
    at = () => 0
    halos.refresh()
    assert.ok(lit.every((c) => c.halo.gone && c.halo.runs === 0))
    assert.equal(watched.size, 0)
    // For a reader who asked for calm the halo is there and does not pulse.
    calm.matches = true
    at = () => Date.now()
    halos.refresh()
    look(cards.map((target) => ({ target, isIntersecting: true })))
    assert.ok(cards.every((c) => !c.halo.gone && c.halo.runs === 0))
    halos.clear()
    at = () => 0
    halos.refresh()
  } finally {
    delete globalThis.IntersectionObserver
  }
})

test('with #still in the address the halos stand still, and everything else moves (TRDD-DNFV62OL)', () => {
  const heard = []
  const calm = { matches: false, addEventListener: (...told) => heard.push(told) }
  assert.equal(logic.steadyOf(calm, { hash: '' }).matches, false)
  assert.equal(logic.steadyOf(calm, { hash: '#still' }).matches, true)
  const steady = logic.steadyOf(calm, { hash: '' })
  calm.matches = true
  assert.equal(steady.matches, true)
  steady.addEventListener('change', heard)
  assert.deepEqual(heard, [['change', heard]])
  // Only the halos: a card that glides, and the glow of new words, follow the wish of the reader alone.
  assert.deepEqual([...read('app.js').matchAll(/\bsteady\b/g)].length, 2)
  assert.match(read('app.js'), /createHalos\(\{ calm: steady,/)
})

// ---- words ----

const old = (text) => logic.words(text).map((word) => ({ text: word, born: 0 }))
const fresh = (result, now) => result.words.filter((w) => w.born === now).map((w) => w.text).join('')

test('only the changed words of a long line are new, and earlier marks stay', () => {
  const line = Array.from({ length: 300 }, (_, i) => `w${i}`).join(' ')
  const first = logic.mergeWords(old(line), line.replace('w150', 'changed here'), 7)
  assert.equal(fresh(first, 7), 'changed here')
  assert.deepEqual(first.gone.map((g) => g.text), ['w150'])
  const second = logic.mergeWords(first.words, line.replace('w150', 'changed here').replace('w20 ', ''), 9)
  assert.equal(fresh(second, 7), 'changed here')
  assert.equal(fresh(second, 9), '')
  assert.equal(second.gone.map((g) => g.text).join('').trim(), 'w20')
})

test('the merged words spell the new text, whatever changed', () => {
  let seed = 3
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n
  for (let round = 0; round < 200; round++) {
    const text = () => Array.from({ length: random(12) }, () => 'abcde'[random(5)]).join(' ')
    const [a, b] = [text(), text()]
    const from = logic.matchItems(logic.words(a), logic.words(b))
    const used = from.filter((i) => i >= 0)
    assert.deepEqual(used, [...new Set(used)].sort((x, y) => x - y), 'positions only grow')
    from.forEach((i, j) => i >= 0 && assert.equal(logic.words(a)[i], logic.words(b)[j]))
    assert.equal(logic.mergeWords(old(a), b, 1).words.map((w) => w.text).join(''), b)
  }
})

test('a text too large for the table is still compared by its unique words', () => {
  const a = Array.from({ length: 9000 }, (_, i) => `u${i}`)
  const b = ['start', ...a.slice(0, 4000), 'middle', ...a.slice(4000), 'end']
  const from = logic.matchItems(['first', ...a, 'last'], b)
  assert.deepEqual(b.filter((_, j) => from[j] < 0), ['start', 'middle', 'end'])
})

test('changed blocks are paired by likeness, so an inserted one is new', () => {
  const p = (text) => ({ kind: 'p', text })
  assert.deepEqual(logic.pairBlocks([p('the glide takes long')], [p('all of this is new'), p('the glide takes very long')]), [-1, 0])
  assert.deepEqual(logic.pairBlocks([p('same words here')], [{ kind: 'h2', text: 'same words here' }]), [-1])
  const field = (name, text) => ({ kind: 'div', name, text })
  assert.deepEqual(logic.pairBlocks([field('updated', '1'), field('column', 'dev')], [field('updated', '2'), field('status', 'x'), field('column', 'live')]), [0, -1, 1])
})

// ---- Markdown ----

/** Just enough of a document to see what the renderer builds. */
const fakeDocument = {
  createTextNode: (data) => ({ data }),
  createElement: (tag) => ({
    tag,
    kids: [],
    attributes: {},
    append(...kids) { this.kids.push(...kids) },
    replaceChildren(...kids) { this.kids = kids },
    setAttribute(name, value) { this.attributes[name] = value },
    set textContent(text) { this.kids = [{ data: text }] },
  }),
}
const show = (el) => (el.data !== undefined ? el.data : `<${el.tag}${el.className ? `.${el.className}` : ''}${el.href ? ` ${el.href}` : ''}>${el.kids.map(show).join('')}</>`)
const page = (text) => parseMarkdown(text).map((node) => show(createRenderer(fakeDocument).render(node))).join('')

test('Markdown blocks', () => {
  assert.equal(page('# One #\n\ntext\nmore\n\n### Three'), '<h1>One</><p>text\nmore</><h3>Three</>')
  assert.equal(page('- a\n- b\n  1. c\n  2. d\n- e'), '<ul><li><p>a</></><li><p>b</><ol><li><p>c</></><li><p>d</></></></><li><p>e</></></>')
  assert.equal(page('- [x] done\n- [ ] open'), '<ul><li.task><span.box done></><p>done</></><li.task><span.box></><p>open</></></>')
  assert.equal(page('| a | b |\n|---|--:|\n| 1 | x \\| y |'), '<table><tr><th>a</><th.right>b</></><tr><td>1</><td.right>x | y</></></>')
  assert.equal(page('> quote\n> - item\n\n---'), '<blockquote><p>quote</><ul><li><p>item</></></></><hr></>')
  assert.equal(page('```sh\n# note\n  ls -la\n```\nafter'), '<pre><span.code-note># note</>\n  ls -la</><p>after</>')
  assert.equal(page('```\nnever closed'), '<pre>never closed</>')
  assert.equal(page('#hashtag and a | pipe'), '<p>#hashtag and a | pipe</>')
  assert.equal(page('3. third'), '<ol><li><p>third</></></>')
  assert.equal(page('a  \nb\r\nc'), '<p>a<br></>b\nc</>')
})

test('Markdown in a line', () => {
  assert.equal(page('**bold** *it* ***both*** ~~cut~~ `a *b*`'), '<p><strong>bold</> <em>it</> <strong><em>both</></> <del>cut</> <code>a *b*</></>')
  assert.equal(page('snake_case_name, 2 * 3 * 4, **open'), '<p>snake_case_name, 2 * 3 * 4, **open</>')
  assert.equal(page('see TRDD-RT5X9GDC. not TRDD-RT5X9GDCX'), '<p>see <span.ref>TRDD-RT5X9GDC</>. not TRDD-RT5X9GDCX</>')
  assert.equal(page('[a **b**](https://e.org/x_(y)) https://e.org/z.'), '<p><a https://e.org/x_(y)>a <strong>b</></> <a https://e.org/z>https://e.org/z</>.</>')
  assert.equal(page('\\*not em\\*'), '<p>*not em*</>')
})

test('markup and unsafe links are shown as typed', () => {
  for (const text of ['<img src=x onerror=alert(1)>', '<script>alert(1)</script>', '[x](javascript:alert(1))', '[x](data:text/html,1)', '[x](docs/a.md)', '![i](file:///etc/passwd)']) {
    assert.equal(page(text), `<p>${text}</>`)
  }
  const [link] = parseMarkdown('[a](https://e.org)').map((node) => createRenderer(fakeDocument).render(node).kids[0])
  assert.equal(link.rel, 'noopener noreferrer')
  assert.equal(link.target, '_blank')
})

test('code colours keep every character', () => {
  const code = 'const a = "x\\"y" // end\n/* open\nif (0x1f) return `t ${a}`'
  for (const lang of ['js', 'py', 'diff', '', 'unknown']) assert.equal(colourCode(code, lang).map((p) => p.text).join(''), code, lang)
  assert.deepEqual(colourCode('return 1 // x', 'js').map((p) => p.kind), ['key', '', 'num', '', 'note'])
})

// Compares sizes, not a time limit: a loaded machine slows both. Four times the text may take far more than four times on
// a bad day, but a quadratic scan takes sixteen times, and on these inputs minutes.
test('the renderer is linear on hostile text of 300 KB', () => {
  const cost = (text) => {
    let best = Infinity
    for (let i = 0; i < 3; i++) {
      const start = process.cpuUsage()
      parseMarkdown(text)
      const { user } = process.cpuUsage(start)
      best = Math.min(best, user / 1000)
    }
    return best
  }
  for (const piece of ['*a _b ', '[', '[a](', '`', '`a ``b ', '**', '> ', '- ', '~~~\n', '| a ', 'https://', '\\', '_*', '](https://e.org/', '/* "']) {
    const small = piece.repeat(Math.ceil(75000 / piece.length))
    const large = piece.repeat(Math.ceil(300000 / piece.length))
    const [a, b] = [cost(small), cost(large)]
    assert.ok(b < Math.max(a, 12) * 12, `${JSON.stringify(piece)}: ${a} ms, then ${b} ms`)
  }
})

test('the plain text of a line is the text that is shown', () => {
  const inline = parseInline('a **b `c`** [d](https://e.org) TRDD-RT5X9GDC')
  assert.equal(plainText(inline), 'a b c d TRDD-RT5X9GDC')
})
