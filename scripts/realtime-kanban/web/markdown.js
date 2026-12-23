// Markdown to a tree, and the tree to DOM nodes. Text only ever becomes text nodes, so a card cannot bring markup in.
// Card bodies reach hundreds of KB with lines of thousands of characters: every scan here moves forward only.

const MAX_DEPTH = 12
const MAX_OPEN = 50

const FENCE = /^ {0,3}(`{3,}|~{3,})([^`]*)$/
const HEADING = /^ {0,3}(#{1,6})(?=\s|$)/
const QUOTE = /^ {0,3}> ?/
const ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])(?=\s|$)/
const REFERENCE = /TRDD-[A-Z0-9]{8}(?![A-Za-z0-9])/g
const TARGET = /\((https?:\/\/[^\s()<>]{1,2000}(?:\([^\s()<>]{0,200}\)[^\s()<>]{0,2000})?)(?: "[^"]{0,500}")?\)/y
const BARE_URL = /https?:\/\/[^\s<>"'`\])}]+/y

// ---- inline ----

const isSpace = (ch) => ch === undefined || /\s/.test(ch)
const isWord = (ch) => ch !== undefined && /[\p{L}\p{N}]/u.test(ch)

function closingTicks(text, from, size) {
  for (let i = text.indexOf('`', from); i !== -1; i = text.indexOf('`', i)) {
    const start = i
    while (text[i] === '`') i++
    if (i - start === size) return start
  }
  return -1
}

/** Nodes: string, { t: 'code'|'ref', text }, { t: 'strong'|'em'|'del', kids }, { t: 'a', href, kids }, { t: 'br' }. */
export function parseInline(text) {
  const out = []
  const open = [] // { mark, at }: at is the place in `out` of the mark itself, kept as text until it is closed
  const unclosed = new Set()
  let plain = ''
  let i = 0

  const flush = () => {
    if (!plain) return
    let from = 0
    for (const m of plain.matchAll(REFERENCE)) {
      if (m.index > from) out.push(plain.slice(from, m.index))
      out.push({ t: 'ref', text: m[0] })
      from = m.index + m[0].length
    }
    if (from < plain.length) out.push(plain.slice(from))
    plain = ''
  }
  const begin = (mark) => {
    flush()
    // The oldest mark is given up, not the newest: one stray asterisk must not switch emphasis off.
    if (open.length === MAX_OPEN) open.shift()
    open.push({ mark, at: out.length })
    out.push(mark)
  }
  const lastOpen = (mark) => open.findLastIndex((o) => o.mark === mark)
  const finish = (index, build) => {
    flush()
    const { at } = open[index]
    open.length = index
    const kids = out.splice(at).slice(1)
    out.push(build(kids))
  }

  while (i < text.length) {
    const ch = text[i]
    if (ch === '\\') {
      const next = text[i + 1]
      if (next === '\n') {
        flush()
        out.push({ t: 'br' })
        i += 2
      } else if (next !== undefined && /[!-/:-@[-`{-~]/.test(next)) {
        plain += next
        i += 2
      } else {
        plain += ch
        i++
      }
    } else if (ch === '`') {
      let end = i
      while (text[end] === '`') end++
      const size = end - i
      const close = unclosed.has(size) ? -1 : closingTicks(text, end, size)
      if (close === -1) {
        unclosed.add(size)
        plain += text.slice(i, end)
        i = end
      } else {
        flush()
        const code = text.slice(end, close).replaceAll('\n', ' ')
        out.push({ t: 'code', text: code.startsWith(' ') && code.endsWith(' ') && code.trim() ? code.slice(1, -1) : code })
        i = close + size
      }
    } else if (ch === '*' || ch === '_' || ch === '~') {
      let end = i
      while (text[end] === ch) end++
      const mark = text.slice(i, end)
      const before = text[i - 1]
      const after = text[end]
      const known = ch === '~' ? mark.length === 2 : mark.length <= 3
      const canClose = known && !isSpace(before) && !(ch === '_' && isWord(after))
      const canOpen = known && !isSpace(after) && !(ch === '_' && isWord(before))
      const partner = canClose ? lastOpen(mark) : -1
      if (partner !== -1) {
        finish(partner, (kids) => {
          if (ch === '~') return { t: 'del', kids }
          if (mark.length === 1) return { t: 'em', kids }
          return { t: 'strong', kids: mark.length === 2 ? kids : [{ t: 'em', kids }] }
        })
      } else if (canOpen) begin(mark)
      else plain += mark
      i = end
    } else if (ch === '[') {
      begin('[')
      i++
    } else if (ch === ']') {
      const partner = lastOpen('[')
      TARGET.lastIndex = i + 1
      const target = partner !== -1 && text[i + 1] === '(' ? TARGET.exec(text) : null
      if (target) {
        finish(partner, (kids) => ({ t: 'a', href: target[1], kids }))
        i = TARGET.lastIndex
      } else {
        if (partner !== -1) open.splice(partner, 1)
        plain += ch
        i++
      }
    } else if (ch === 'h' && text.startsWith('http', i) && !isWord(text[i - 1])) {
      BARE_URL.lastIndex = i
      const url = BARE_URL.exec(text)?.[0].replace(/[.,;:!?*_~]{1,20}$/, '')
      // Inside a link's own text it stays text: links do not nest.
      if (url && !open.some((o) => o.mark === '[')) {
        flush()
        out.push({ t: 'a', href: url, kids: [url] })
        i += url.length
      } else {
        plain += url ?? ch
        i += url?.length ?? 1
      }
    } else if (ch === '\n') {
      const hard = plain.endsWith('  ')
      if (hard) {
        plain = plain.trimEnd()
        flush()
        out.push({ t: 'br' })
      } else plain += ch
      i++
    } else {
      plain += ch
      i++
    }
  }
  flush()
  return out
}

export const plainText = (nodes) => nodes.map((n) => (typeof n === 'string' ? n : n.text ?? (n.t === 'br' ? '\n' : plainText(n.kids)))).join('')

// ---- blocks ----

const indentOf = (line) => line.length - line.trimStart().length

function isRule(line) {
  const first = line.trimStart()[0]
  if ((first !== '-' && first !== '*' && first !== '_') || indentOf(line) > 3) return false
  const marks = line.replace(/\s/g, '')
  return marks.length >= 3 && [...marks].every((ch) => ch === first)
}

function cells(line) {
  const row = line.trim()
  const out = ['']
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '\\' && row[i + 1] === '|') {
      out[out.length - 1] += '|'
      i++
    } else if (row[i] === '|') out.push('')
    else out[out.length - 1] += row[i]
  }
  if (row.startsWith('|')) out.shift()
  if (row.endsWith('|') && !row.endsWith('\\|')) out.pop()
  return out.map((cell) => cell.trim())
}

function isTable(line, next) {
  if (!line.includes('|') || next === undefined || !next.includes('-') || !/^[\s|:-]+$/.test(next)) return false
  const rule = cells(next)
  return rule.every((cell) => /^:?-+:?$/.test(cell)) && rule.length === cells(line).length
}

const startsBlock = (line, next) =>
  FENCE.test(line) || HEADING.test(line) || QUOTE.test(line) || ITEM.test(line) || isRule(line) || isTable(line, next)

const leaf = (t, text, more) => ({ t, src: text, inline: parseInline(text), ...more })
const branch = (t, src, kids, more) => ({ t, src, kids, ...more })

function heading(line) {
  const level = HEADING.exec(line)[1].length
  let text = line.trim().slice(level).trim()
  let end = text.length
  while (text[end - 1] === '#') end--
  if (end < text.length && (end === 0 || isSpace(text[end - 1]))) text = text.slice(0, end).trimEnd()
  return leaf(`h${level}`, text)
}

function table(lines, at) {
  const sides = cells(lines[at + 1]).map((c) => (c.endsWith(':') ? (c.startsWith(':') ? 'center' : 'right') : ''))
  const row = (line, t) => {
    const texts = cells(line)
    return branch('tr', line, sides.map((side, i) => leaf(t, texts[i] ?? '', { side })))
  }
  const rows = [row(lines[at], 'th')]
  let end = at + 2
  while (end < lines.length && lines[end].includes('|')) rows.push(row(lines[end++], 'td'))
  return { node: branch('table', lines.slice(at, end).join('\n'), rows), end }
}

/** One item: its own lines without their indent, and where the next one starts. */
function item(lines, at) {
  const head = ITEM.exec(lines[at])
  const width = head[0].length
  const rest = lines[at].slice(width)
  const gap = indentOf(rest)
  const inner = width + (rest.trim() === '' || gap > 4 ? 1 : gap)
  const own = [lines[at].slice(inner)]
  let end = at + 1
  for (; end < lines.length; end++) {
    const line = lines[end]
    if (line.trim() === '') {
      own.push('')
      continue
    }
    const indent = indentOf(line)
    const nested = indent >= inner || (indent >= 2 && ITEM.test(line.trimStart()))
    const goesOn = own.at(-1) !== '' && !startsBlock(line, lines[end + 1])
    if (!nested && !goesOn) break
    own.push(line.slice(Math.min(indent, inner)))
  }
  while (own.at(-1) === '' && own.length > 1) own.pop()
  return { own, end, marker: head[2] }
}

function list(lines, at, depth) {
  const kindOf = (marker) => (/\d/.test(marker) ? 'ol' : 'ul')
  const kids = []
  const kind = kindOf(ITEM.exec(lines[at])[2])
  const start = Number.parseInt(lines[at].trimStart(), 10)
  let end = at
  while (end < lines.length) {
    const head = ITEM.exec(lines[end])
    if (!head || kindOf(head[2]) !== kind || isRule(lines[end])) break
    const next = item(lines, end)
    const src = next.own.join('\n')
    const task = /^\[([ xX])\](?:\s|$)/.exec(next.own[0])
    if (task) next.own[0] = next.own[0].slice(4)
    kids.push(branch('li', src, parseBlocks(next.own, depth + 1), task ? { done: task[1] !== ' ' } : {}))
    end = next.end
  }
  return { node: branch(kind, lines.slice(at, end).join('\n'), kids, kind === 'ol' ? { start } : {}), end }
}

function parseBlocks(lines, depth) {
  const out = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') {
      i++
      continue
    }
    const fence = FENCE.exec(line)
    if (fence) {
      const pad = indentOf(line)
      const body = []
      let end = i + 1
      const closes = (l) => l.trim().length >= fence[1].length && indentOf(l) < 4 && [...l.trim()].every((ch) => ch === fence[1][0])
      for (; end < lines.length && !closes(lines[end]); end++) body.push(lines[end].slice(Math.min(indentOf(lines[end]), pad)))
      const text = body.join('\n')
      out.push({ t: 'pre', src: `${fence[2]}\n${text}`, lang: fence[2].trim().split(/\s/)[0].toLowerCase(), text })
      i = end + 1
    } else if (HEADING.test(line)) {
      out.push(heading(line))
      i++
    } else if (isRule(line)) {
      out.push({ t: 'hr', src: '---' })
      i++
    } else if (isTable(line, lines[i + 1])) {
      const { node, end } = table(lines, i)
      out.push(node)
      i = end
    } else if (depth < MAX_DEPTH && QUOTE.test(line)) {
      const own = []
      while (i < lines.length && QUOTE.test(lines[i])) own.push(lines[i++].replace(QUOTE, ''))
      out.push(branch('blockquote', own.join('\n'), parseBlocks(own, depth + 1)))
    } else if (depth < MAX_DEPTH && ITEM.test(line)) {
      const { node, end } = list(lines, i, depth)
      out.push(node)
      i = end
    } else if (indentOf(line) >= 4) {
      const own = []
      while (i < lines.length && (indentOf(lines[i]) >= 4 || lines[i].trim() === '')) own.push(lines[i++].slice(4))
      const text = own.join('\n').trimEnd()
      out.push({ t: 'pre', src: text, lang: '', text })
    } else {
      const own = [line.trimStart()]
      i++
      while (i < lines.length && lines[i].trim() !== '' && !startsBlock(lines[i], lines[i + 1])) own.push(lines[i++].trimStart())
      out.push(leaf('p', own.join('\n').trimEnd()))
    }
  }
  return out
}

export function parseMarkdown(text) {
  const lines = text.split(/\r\n|\r|\n/).map((line) => line.replace(/^[ \t]+/, (pad) => pad.replaceAll('\t', '    ')))
  return parseBlocks(lines, 0)
}

// ---- code colours ----

const KEYWORDS = new Set(('as async await bool boolean break case catch class const continue def default del do done elif else enum esac except export extends extern ' +
  'false fi final finally fn for from func function if impl import in int interface is let local loop match mod mut new nil none None not null or and pass ' +
  'private protected pub public raise return self static str string struct super switch then this throw trait True False true try type undefined use var void where while with yield').split(' '))
const HASH_COMMENTS = new Set('py python sh bash zsh shell console yaml yml toml rb ruby make makefile dockerfile ini conf r'.split(' '))
const TEXTS = /(?<s>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*(?:`|$))/
const NUMBERS = /(?<n>\b\d[\w.]*)/
const NAMES = /(?<w>[A-Za-z_$][\w$]*)/
// The comment comes first: a quote inside a comment opens no text.
const tokensAfter = (comment) => new RegExp([comment, TEXTS, NUMBERS, NAMES].map((part) => part.source).join('|'), 'g')
const SLASH_TOKENS = tokensAfter(/(?<c>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))/)
const HASH_TOKENS = tokensAfter(/(?<c>(?<![^\s])#[^\n]*)/)
const DIFF_LINES = { '+': 'add', '-': 'cut', '@': 'key' }

/** Pieces of { kind, text }; kind is '', 'note', 'text', 'num', 'key', 'add' or 'cut'. */
export function colourCode(text, lang) {
  if (lang === 'diff' || lang === 'patch') return text.split(/(?<=\n)/).map((line) => ({ kind: DIFF_LINES[line[0]] ?? '', text: line }))
  const out = []
  if (!lang || lang === 'text' || lang === 'txt') return text ? [{ kind: '', text }] : out
  let from = 0
  const push = (kind, piece) => {
    if (kind === '' && out.at(-1)?.kind === '') out.at(-1).text += piece
    else out.push({ kind, text: piece })
  }
  for (const m of text.matchAll(HASH_COMMENTS.has(lang) ? HASH_TOKENS : SLASH_TOKENS)) {
    const { c, s, n } = m.groups
    const kind = c !== undefined ? 'note' : s !== undefined ? 'text' : n !== undefined ? 'num' : KEYWORDS.has(m[0]) ? 'key' : ''
    if (m.index > from) push('', text.slice(from, m.index))
    push(kind, m[0])
    from = m.index + m[0].length
  }
  if (from < text.length) push('', text.slice(from))
  return out
}

// ---- DOM ----

export const isLeaf = (node) => node.inline !== undefined || node.text !== undefined
export const leafText = (node) => node.text ?? plainText(node.inline)

export function createRenderer(doc) {
  const make = (tag, className) => {
    const el = doc.createElement(tag)
    if (className) el.className = className
    return el
  }

  function inline(parent, nodes) {
    for (const node of nodes) {
      if (typeof node === 'string') {
        parent.append(doc.createTextNode(node))
        continue
      }
      const el = make(node.t === 'ref' ? 'span' : node.t, node.t === 'ref' ? 'ref' : '')
      if (node.t === 'a') {
        el.href = node.href
        el.target = '_blank'
        el.rel = 'noopener noreferrer'
      }
      if (node.text !== undefined) el.textContent = node.text
      else if (node.kids) inline(el, node.kids)
      parent.append(el)
    }
  }

  function fillLeaf(el, node) {
    el.replaceChildren()
    if (node.inline) inline(el, node.inline)
    else {
      for (const { kind, text } of colourCode(node.text, node.lang)) {
        if (!kind) el.append(doc.createTextNode(text))
        else {
          const piece = make('span', `code-${kind}`)
          piece.textContent = text
          el.append(piece)
        }
      }
    }
  }

  function tick(node) {
    node.box.className = node.done ? 'box done' : 'box'
    node.box.setAttribute('aria-label', node.done ? 'done' : 'to do')
  }

  /** Gives the node its element, and calls `onLeaf` for each leaf below it. */
  function render(node, onLeaf = () => {}) {
    const el = make(node.t)
    node.el = el
    if (node.side) el.className = node.side
    if (node.start > 1) el.setAttribute('start', String(node.start))
    if (node.done !== undefined) {
      el.className = 'task'
      node.box = make('span')
      node.box.setAttribute('role', 'img')
      tick(node)
      el.append(node.box)
    }
    if (isLeaf(node)) {
      fillLeaf(el, node)
      onLeaf(node)
    } else for (const kid of node.kids ?? []) el.append(render(kid, onLeaf))
    return el
  }

  return { render, fillLeaf, tick, inline }
}
