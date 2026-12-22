/* global document, window */

import { RECENT_MS, matchItems, mergeWords, pairBlocks, words } from './logic.js'
import { createRenderer, isLeaf, leafText, parseMarkdown } from './markdown.js'
import { createGlow } from './glow.js'

const FADE_MS = 1400
const ISO_DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)$/

/**
 * The full text of one card, kept up to date while it is open.
 * A tree node keeps its element (`el`) and, once it changed, its words with the time each came (`words`).
 */
export function createViewer({ dialog, calm, make, dress, readable, when }) {
  const { render, fillLeaf, tick } = createRenderer(document)
  const glow = createGlow({
    calm,
    frame: (level) => {
      const tint = (share) => `color-mix(in oklab, var(--accent) ${Math.round(level * share)}%, transparent)`
      return { backgroundColor: tint(46), boxShadow: `0 0 9px 2px ${tint(60)}` }
    },
    // The mark goes, its text stays; a task box is marked itself.
    onEnd: (el) => el.classList.contains('fresh') && el.replaceWith(...el.childNodes),
  })

  const bar = make('div', 'viewer-bar')
  const id = make('span', 'id')
  const name = make('span', 'name')
  const scope = make('span', 'scope')
  const close = make('button', 'close')
  close.type = 'button'
  close.setAttribute('aria-label', 'Close')
  close.append(cross())
  bar.append(id, name, scope, close)

  const scroller = make('div', 'viewer-scroll')
  scroller.tabIndex = 0
  scroller.autofocus = true
  const note = make('p', 'viewer-note')
  note.setAttribute('role', 'status')
  const title = make('h2', 'viewer-title')
  title.id = 'viewer-title'
  const facts = make('dl', 'viewer-meta')
  const body = make('article', 'viewer-body')
  scroller.append(title, note, facts, body)
  dialog.append(bar, scroller)
  dialog.setAttribute('aria-labelledby', title.id)

  /** The open card: { k, changed, gone, loading, again, titleNode, facts, body }; the trees are null until it was read. */
  let shown = null

  function cross() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 16 16')
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    line.setAttribute('d', 'M3 3l10 10M13 3L3 13')
    svg.append(line)
    return svg
  }

  function say(text) {
    if (note.textContent !== text) note.textContent = text
    note.hidden = !text
  }

  // ---- marks on changed text ----

  /** Calls `visit(node, start, length)` for each text node, by its place in the plain text of the leaf. */
  function eachText(el, visit) {
    let at = 0
    const walk = (node) => {
      if (node.nodeType === 3) {
        const { length } = node.data
        visit(node, at, length)
        at += length
      } else if (node.nodeName === 'BR') at++
      else for (const kid of [...node.childNodes]) walk(kid)
    }
    walk(el)
  }

  function freshRanges(list, now) {
    const ranges = []
    let at = 0
    for (const { text, born } of list) {
      const last = ranges.at(-1)
      if (now - born < RECENT_MS) {
        if (last?.end === at && last.born === born) last.end += text.length
        else ranges.push({ start: at, end: at + text.length, born })
      }
      at += text.length
    }
    return ranges
  }

  function markFresh(el, ranges) {
    if (!ranges.length) return
    let next = 0
    eachText(el, (node, start, length) => {
      let from = start
      let rest = node
      // A range may lie wholly in a line break, which has no text node.
      while (next < ranges.length && ranges[next].end <= start) next++
      while (next < ranges.length && ranges[next].start < start + length) {
        const range = ranges[next]
        const head = Math.max(range.start, from)
        const tail = Math.min(range.end, start + length)
        if (head > from) rest = rest.splitText(head - from)
        const after = tail < start + length ? rest.splitText(tail - head) : null
        const mark = make('span', 'fresh')
        rest.replaceWith(mark)
        mark.append(rest)
        glow.add(mark, range.born)
        from = tail
        rest = after
        if (range.end > start + length) break
        next++
        if (!rest) break
      }
    })
  }

  function placeGone(el, list, gone) {
    const starts = [0]
    for (const { text } of list) starts.push(starts.at(-1) + text.length)
    for (const { at, text } of gone.toReversed()) {
      const place = starts[at]
      const ghost = make('del', 'gone', text)
      let put = false
      eachText(el, (node, start, length) => {
        if (put || place < start || place > start + length) return
        put = true
        // Beside a mark, not in it: the removed text does not glow.
        const holder = node.parentNode.className === 'fresh' ? node.parentNode : node
        if (place === start + length) holder.after(ghost)
        else if (place === start) holder.before(ghost)
        else node.splitText(place - start).before(ghost)
      })
      if (!put) el.append(ghost)
      fadeOut(ghost)
    }
  }

  function fadeOut(el) {
    el.setAttribute('aria-hidden', 'true')
    el.classList.add('gone')
    el.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: 'ease-in', fill: 'forwards' }).onfinish = () => keepPlace(() => el.remove())
  }

  // ---- patching ----

  /** What the reader is looking at stays where it is while text above it grows or goes. */
  function keepPlace(change) {
    const top = scroller.getBoundingClientRect().top
    const held = scroller.scrollTop > 0
      ? [...facts.children, ...body.children].find((el) => !el.classList.contains('gone') && el.getBoundingClientRect().bottom > top)
      : null
    const before = held?.getBoundingClientRect().top
    change()
    if (held?.isConnected) scroller.scrollTop += held.getBoundingClientRect().top - before
  }

  const signature = (node) => `${node.t} ${node.done ?? ''} ${node.src}`
  const item = (node) => ({ kind: node.t, name: node.name, text: node.src })

  function updateLeaf(old, next, now) {
    const { words: merged, gone, kept } = mergeWords(old.words ?? words(leafText(old)).map((text) => ({ text, born: 0 })), leafText(next), now)
    old.src = next.src
    old.inline = next.inline
    old.text = next.text
    old.lang = next.lang
    old.words = merged
    fillLeaf(old.el, old)
    markFresh(old.el, freshRanges(merged, now))
    // A rewritten text has nothing in common to thread the old words into.
    if (kept) placeGone(old.el, merged, gone)
  }

  function update(old, next, now) {
    if (isLeaf(old)) {
      updateLeaf(old, next, now)
      return
    }
    old.src = next.src
    if (old.done !== next.done && old.box && next.done !== undefined) {
      old.done = next.done
      tick(old)
      glow.add(old.box, now)
    }
    old.kids = patch(old.el, old.kids ?? [], next.kids ?? [], now)
  }

  const renderFresh = (node, now) => render(node, (leaf) => {
    leaf.words = words(leafText(leaf)).map((text) => ({ text, born: now }))
    markFresh(leaf.el, freshRanges(leaf.words, now))
  })

  /** Makes the children of `parent` show `news`, keeping every element that can stay; returns the tree now shown. */
  function patch(parent, olds, news, now) {
    const same = matchItems(olds.map(signature), news.map(signature))
    const became = [...same]
    // Between two blocks that stayed, the changed ones are paired among themselves.
    for (let j = 0, from = 0; j < news.length; j++) {
      if (same[j] < 0) {
        let end = j
        while (end < news.length && same[end] < 0) end++
        const pairs = pairBlocks(olds.slice(from, same[end] ?? olds.length).map(item), news.slice(j, end).map(item))
        pairs.forEach((i, n) => {
          if (i >= 0) became[j + n] = from + i
        })
        j = end
      }
      from = same[j] + 1
    }
    const stays = new Set()
    const result = news.map((node, j) => {
      const old = olds[became[j]]
      if (!old) return node
      if (same[j] < 0) update(old, node, now)
      stays.add(old)
      return old
    })
    for (const old of olds) if (!stays.has(old)) fadeOut(old.el)
    let next = null
    for (const node of result.toReversed()) {
      if (!node.el) parent.insertBefore(renderFresh(node, now), next)
      next = node.el
    }
    return result
  }

  // ---- one card ----

  function factTree({ meta, file, card }) {
    const rows = [...meta.filter(([field]) => field !== 'title'), ['file', file], ['file last changed', card.changed ? when(card.changed) : '']]
    return rows.map(([field, value]) => {
      const list = /^\[(.*)\]$/s.exec(value)
      const text = ISO_DATE.test(value) ? when(Date.parse(value)) : (list ? list[1] : value).trim()
      const shownName = readable(field.replaceAll('-', '_')).replace(/\btrdd\b/gi, 'TRDD')
      return {
        t: 'div',
        name: field,
        src: `${field} ${value}`,
        kids: [{ t: 'dt', src: field, inline: [shownName] }, { t: 'dd', name: field, src: value, inline: [text || 'none'] }],
      }
    })
  }

  function show(data) {
    const now = Date.now()
    const first = !shown.body
    const heading = { t: 'span', name: 'title', src: data.card.title, inline: [data.card.title || 'Untitled'] }
    const parts = [[title, 'title', [heading]], [facts, 'facts', factTree(data)], [body, 'body', parseMarkdown(data.body)]]
    if (first) {
      for (const [parent, part, tree] of parts) {
        parent.replaceChildren(...tree.map((node) => render(node)))
        shown[part] = tree
      }
      scroller.scrollTop = 0
    } else {
      keepPlace(() => {
        for (const [parent, part, tree] of parts) shown[part] = patch(parent, shown[part], tree, now)
      })
      glow.refresh()
    }
    shown.changed = data.card.changed
    say(data.cut ? 'This file is very large: only its first 2 MiB are shown.' : '')
  }

  const LEFT = 'This card has left the board. The text below is the last version that was read.'

  async function load() {
    const card = shown
    if (card.loading) {
      card.again = true
      return
    }
    card.loading = true
    let failure = ''
    try {
      do {
        card.again = false
        const reply = await fetch(`/card?k=${encodeURIComponent(card.k)}`)
        const data = reply.ok ? await reply.json() : null
        if (shown !== card) return
        if (data) show(data)
        else failure = reply.status === 404 ? LEFT : 'This card could not be read.'
      } while (card.again)
    } catch {
      failure = 'This card could not be read: the page is offline.'
    } finally {
      card.loading = false
    }
    if (failure && shown === card) say(failure)
  }

  function head(card) {
    dress(dialog, card.project)
    if (id.textContent !== card.id) id.textContent = card.id
    if (name.textContent !== card.project.name) name.textContent = card.project.name
    scope.textContent = `${card.scope} scope`
    scope.className = `scope scope-${card.scope}`
  }

  function open(card) {
    shown = { k: card.k, changed: card.changed, gone: false, loading: false, again: false, body: null }
    head(card)
    title.replaceChildren(card.title || 'Untitled')
    facts.replaceChildren()
    body.replaceChildren()
    say('Reading the card')
    dialog.showModal()
    if (!calm.matches) dialog.animate({ opacity: [0, 1], transform: ['translateY(10px) scale(0.98)', 'none'] }, { duration: 220, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' })
    load()
  }

  /** Called after each change of the board with the card as it is now, or undefined when it has left. */
  function sync(card) {
    if (!card) {
      shown.gone = true
      say(LEFT)
      return
    }
    head(card)
    if (card.changed === shown.changed && !shown.gone) return
    shown.gone = false
    // Set before the reply: the same event must not ask twice.
    shown.changed = card.changed
    load()
  }

  close.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    shown = null
    glow.clear()
    facts.replaceChildren()
    body.replaceChildren()
  })
  // Both ends of the click: a selection dragged out of the text must not close it.
  let pressedOutside = false
  const outside = (event) => {
    const r = dialog.getBoundingClientRect()
    return event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
  }
  window.addEventListener('pointerdown', (event) => {
    pressedOutside = outside(event)
  })
  dialog.addEventListener('click', (event) => {
    if (pressedOutside && outside(event)) dialog.close()
  })

  return { open, sync, key: () => shown?.k }
}
