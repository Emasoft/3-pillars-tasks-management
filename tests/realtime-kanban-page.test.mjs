// TRDD-RT5X9GDC: the live kanban page is watched, never operated, and has no size limits: the document's own scrollbars
// are the only ones. Its policy (default-src 'none', script-src 'self', style-src 'self') also blocks inline code. WHY
// a static check: each of these breaks silently, and only on the screen of the person who is watching.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'realtime-kanban', 'web')
const read = (name) => fs.readFileSync(path.join(WEB, name), 'utf8')
const html = read('index.html')
const css = read('app.css')
const js = read('app.js')

const CONTROLS = ['a', 'button', 'input', 'select', 'textarea', 'form', 'details', 'dialog', 'iframe']

test('the page has no control and nothing that takes focus', () => {
  const tags = new Set([...html.matchAll(/<([a-z][a-z0-9]*)/gi)].map((m) => m[1].toLowerCase()))
  for (const m of js.matchAll(/(?:make|createElement)\(\s*'([^']+)'/g)) tags.add(m[1])
  assert.ok(tags.has('header') && tags.has('section'), 'the tag scan found neither the markup nor the script tags')
  for (const tag of CONTROLS) assert.ok(!tags.has(tag), `<${tag}> is a control`)
  for (const text of [html, js]) {
    assert.doesNotMatch(text, /tabindex|contenteditable|draggable|accesskey|popover/i)
  }
  // A tooltip needs a pointer, and a hover style promises a control.
  assert.doesNotMatch(html, /\stitle\s*=/i)
  assert.doesNotMatch(js, /\bel\.title\s*=|setAttribute\(\s*'title'/)
  assert.doesNotMatch(css, /:hover|:active|cursor\s*:/i)
})

test('the script listens to the stream and the window size, never to the reader', () => {
  const events = [...js.matchAll(/addEventListener\(\s*([^,]+),/g)].map((m) => m[1]).sort()
  assert.deepEqual(events, ["'error'", "'resize'", 'name'])
  assert.doesNotMatch(js, /\.on(?:click|key|pointer|mouse|touch|drag|wheel)/i)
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
  assert.doesNotMatch(js, /https?:|\bimport\b|\bfetch\(/)
})

test('no inner scroller and no size limit', () => {
  assert.doesNotMatch(css, /overflow(?:-[xy]|-block|-inline)?\s*:/i)
  assert.doesNotMatch(css, /max-(?:height|width|block-size|inline-size)|line-clamp|text-overflow|clip-path/i)
  assert.doesNotMatch(js, /overflow|maxHeight|maxWidth/)
})

test('reduced motion is honoured and the last moves are announced', () => {
  assert.match(js, /prefers-reduced-motion: reduce/)
  assert.match(html, /id="moves"[^>]*aria-live="polite"/)
})
