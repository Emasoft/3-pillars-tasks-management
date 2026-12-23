import { RECENT_MS, glowAt, pulseLevels } from './logic.js'

const MAX_PULSING = 60
const STEP_MS = 5000

/**
 * The slow glow of what changed in the last minutes. `frame(level)` gives the style for a strength from 0 to 1.
 * Few elements pulse, each with one animation as long as the whole glow. Many, or a reader who asked for calm, get a
 * still glow lowered every few seconds: thousands of running animations would stop the page.
 */
export function createGlow({ frame, calm, onEnd = () => {} }) {
  const items = new Map() // el -> { at, anim }
  const levels = pulseLevels().map(frame)
  const keyframes = { easing: 'ease-in-out' }
  for (const name of Object.keys(levels[0])) keyframes[name] = levels.map((style) => style[name])
  let timer = null

  function still(el, item, style) {
    item.anim?.cancel()
    item.anim = null
    Object.assign(el.style, style)
  }

  function refresh() {
    const now = Date.now()
    for (const [el, { at }] of items) {
      if (now - at < RECENT_MS) continue
      remove(el)
      onEnd(el)
    }
    const pulsing = !calm.matches && items.size <= MAX_PULSING
    for (const [el, item] of items) {
      if (!pulsing) still(el, item, frame(glowAt(now - item.at)))
      else if (!item.anim) {
        item.anim = el.animate(keyframes, { duration: RECENT_MS })
        // Not from the start: after a reload the glow goes on where it was.
        item.anim.currentTime = Math.max(0, now - item.at)
      }
    }
    if (items.size && !timer) timer = setInterval(refresh, STEP_MS)
    if (!items.size) {
      clearInterval(timer)
      timer = null
    }
  }

  function add(el, at) {
    const old = items.get(el)
    if (old?.at === at) return
    old?.anim?.cancel()
    items.set(el, { at, anim: null })
  }

  function remove(el) {
    items.get(el)?.anim?.cancel()
    items.delete(el)
  }

  function clear() {
    for (const el of [...items.keys()]) remove(el)
  }

  return { add, remove, refresh, clear }
}
