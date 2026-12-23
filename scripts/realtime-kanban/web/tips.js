/* global document, window */

const DELAY_MS = 550
const GAP_PX = 14
const EDGE_PX = 8

/** What a card in each column is waiting for or has reached. */
export const COLUMN_TIPS = {
  proposal: 'Proposed, not accepted yet.',
  planned: 'Accepted, and waiting to enter the board.',
  backburner: 'Parked: an idea kept for later, not approved yet.',
  approval: 'Waiting for the approval that the card asks for.',
  design: 'The details of the solution are being written into the card.',
  design_ai_review: 'Claude is reviewing the design.',
  design_human_review: 'The design is waiting for your review.',
  todo: 'Approved and designed: ready to be picked up.',
  verify_assumptions: 'Each claim of the card is being checked before work starts.',
  plan: 'The steps of the work are being planned.',
  dispatch: 'Being handed to the agent that will do it.',
  dev: 'Being built now.',
  testing: 'Built, and being tested.',
  ai_review: 'Claude is reviewing the finished work.',
  human_review: 'The finished work is waiting for your review.',
  complete: 'Done: everything the card promised is delivered.',
  publish: 'Being released.',
  published: 'Released.',
  deploy: 'Being put into operation.',
  live: 'In operation.',
  live_auditing: 'In operation, and being checked there.',
  blocked: 'Cannot go on until something else is done. Click a card here to turn its blockers red.',
  failed: 'Tried without success. It can be tried again.',
  superseded: 'Replaced by another card.',
  refused: 'Proposed and turned down.',
  completed: 'Closed as done.',
  cancelled: 'Given up on purpose.',
}

const FIELD_TIPS = {
  'trdd id': 'The id of this card. Other cards and commits name it so.',
  column: 'The place of the card on the board.',
  status: 'What the card is: a proposal, a task in hand, and so on. The column says how far it has come.',
  created: 'When the card was written.',
  updated: 'When what the card says last changed.',
  'current owner': 'Who looks after the card.',
  'created by': 'Who wrote the card.',
  assignee: 'Who does the work.',
  'task type': 'The kind of work.',
  'min approval requirement': 'The lowest rank that may approve this card.',
  scope: 'Where the card belongs: this machine, this project or every project.',
  'blocked by': 'What must be done first.',
  'unblock when': 'The condition that ends the block.',
  'parent trdd': 'The card that this one is a part of.',
  npt: 'Cards that must be finished before work on this one starts.',
  eht: 'Cards that must be finished before this one can be complete.',
  'relevant rules': 'The project rules that apply to this card.',
  'implementation commits': 'The commits that hold the work.',
  'release via': 'How the result is released.',
  file: 'The file of the card, inside its design folder.',
  'file last changed': 'When the file was last written, for any reason.',
}

const ofColumn = (el) => COLUMN_TIPS[el.closest('.lane').dataset.column] ?? 'Cards whose column this board does not know.'

/** Which elements explain themselves, and how. The innermost one under the pointer speaks. */
const TIPS = [
  ['h1', 'The cards of every Claude Code session that runs on this machine. The page only shows them: it never changes a card.'],
  ['.status', (el) => (el.closest('.is-lost') ? 'The helper behind this page has stopped, so nothing here is updated.' : 'The page is connected: a change of a card shows at once.')],
  ['.moves', 'The last cards that changed column, the newest first.'],
  ['.project.all', 'Shows every project. Click again when all are shown to hide them all.'],
  ['.project', (el) => (el.getAttribute('aria-checked') === 'true' ? 'Shown on the board. Click to hide its cards.' : 'Hidden. Click to show its cards.')],
  ['.count', 'How many cards are in this column, counting only the projects shown.'],
  ['.lane-head', ofColumn],
  ['.eye', 'Opens the whole card to read.'],
  ['.close', 'Closes the card.'],
  ['.scope-local', 'This card is only on this machine and is not shared.'],
  ['.scope-project', 'This card belongs to the project and is shared with it.'],
  ['.scope-global', 'This card belongs to no single project: it is about all of them.'],
  ['.type', 'The kind of work, such as a feature or a bug fix.'],
  ['.card .created', 'When the card was written.'],
  ['.card .updated', 'When the card was last changed or moved.'],
  ['.blocker, .blocker .id', 'The oldest thing still in the way of this card. Click the card to turn all of its blockers red.'],
  ['.raw, .raw .id', 'The column written in the card. This board has no such column.'],
  ['.damaged, .damaged .id', 'The header of this card cannot be read, so its column is not known. trddgrep lint says how to repair it.'],
  ['.name', 'The project of this card. The border on top has its color.'],
  ['.card .id, .viewer-bar .id', 'The id of this card. Other cards and commits name it so.'],
  ['.card.blocking', 'A selected card is waiting for this one.'],
  ['.alarm .card.picked', 'Selected: its blockers are red. Click again to deselect it, or press Escape to deselect all.'],
  ['.alarm .card', 'Click to select this card and turn its blockers red.'],
  ['.card.picked', 'Selected. Click again to deselect it, or press Escape to deselect all.'],
  ['.card', 'Click to select this card.'],
  ['.viewer-body .fresh, .viewer-meta .fresh', 'Changed in the last three minutes.'],
  ['.viewer-meta div', (el) => FIELD_TIPS[el.querySelector('dt').textContent.toLowerCase()] ?? 'A field from the header of the card.'],
]

/** The element at or above `target` that explains itself, with its text; null when none does. */
export function tipFor(target) {
  for (let el = target; el?.matches; el = el.parentElement) {
    const found = TIPS.find(([selector]) => el.matches(selector))
    if (found) return { el, text: typeof found[1] === 'function' ? found[1](el) : found[1] }
  }
  return null
}

/** One bubble for the whole page: a tooltip per element would be tens of thousands. */
export function createTips(make) {
  const bubble = make('div', 'tip')
  bubble.id = 'tip'
  bubble.setAttribute('role', 'tooltip')
  // In the top layer, so it also shows above the open card.
  bubble.popover = 'manual'
  const words = make('p')
  bubble.append(words)
  document.body.append(bubble)

  let anchor = null
  let timer = 0
  let at = { x: 0, y: 0 }

  function hide() {
    clearTimeout(timer)
    if (anchor?.getAttribute('aria-describedby') === bubble.id) anchor.removeAttribute('aria-describedby')
    anchor = null
    if (bubble.matches(':popover-open')) bubble.hidePopover()
  }

  function place() {
    const { width, height } = words.getBoundingClientRect()
    const below = at.y + GAP_PX + 4
    const top = below + height + EDGE_PX > window.innerHeight ? at.y - GAP_PX - height : below
    bubble.style.left = `${Math.max(EDGE_PX, Math.min(at.x + GAP_PX, window.innerWidth - width - EDGE_PX))}px`
    bubble.style.top = `${Math.max(EDGE_PX, top)}px`
  }

  function aim(target, delay) {
    const el = tipFor(target)?.el ?? null
    if (el === anchor) return
    hide()
    if (!el) return
    anchor = el
    timer = setTimeout(() => {
      // Read now: the card may have moved or been selected while the pointer rested.
      const text = el.isConnected && tipFor(el)?.text
      if (!text) return hide()
      words.textContent = text
      el.setAttribute('aria-describedby', bubble.id)
      bubble.showPopover()
      place()
    }, delay)
  }

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return
    // While a button is held the reader is selecting text.
    if (event.buttons) return hide()
    if (!bubble.matches(':popover-open')) at = { x: event.clientX, y: event.clientY }
    aim(event.target, DELAY_MS)
  })
  document.documentElement.addEventListener('pointerleave', hide)
  for (const name of ['pointerdown', 'keydown']) document.addEventListener(name, hide)
  document.addEventListener('scroll', hide, { capture: true, passive: true })
  document.addEventListener('focusin', (event) => {
    if (!event.target.matches(':focus-visible') || event.target.closest('.viewer-scroll')) return
    const r = event.target.getBoundingClientRect()
    at = { x: r.left, y: r.bottom - GAP_PX / 2 }
    aim(event.target, DELAY_MS)
  })
  document.addEventListener('focusout', hide)

  return { check: () => anchor && !anchor.isConnected && hide() }
}
