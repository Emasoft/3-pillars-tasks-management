/* global IntersectionObserver */

import { haloAt } from './logic.js'

const STEP_MS = 4000

/**
 * The halos that show how long ago each card changed. `recent()` gives [{ el, at }] of the cards on the board, in any order.
 * Shadow and colour are set when a halo reaches its next step; the pulse only fades what is painted.
 *
 * Every card that changed has one, however many they are (order of the USER, TRDD-AFS5HTNJ): the halo is a signal, and one left out would say
 * that nothing changed. What saves work is that a halo out of sight does not pulse: it stands there and starts when it is scrolled into view.
 */
export function createHalos({ recent, calm, make }) {
  const halos = new Map() // card element -> { el, look, strength, anim, seen }
  const sight = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const halo = halos.get(target)
      if (!halo) continue
      halo.seen = isIntersecting
      pulse(halo)
    }
  }, { rootMargin: '80px' })
  let timer = null

  function pulse(halo) {
    const { period, low } = halo.look
    if (!halo.seen || calm.matches) {
      halo.anim?.cancel()
      halo.anim = null
      return
    }
    const frames = { opacity: [1, low, 1], easing: 'ease-in-out' }
    if (!halo.anim) {
      halo.anim = halo.el.animate(frames, { duration: period, iterations: Infinity })
      return
    }
    // In step with itself: a slower pulse goes on from where the faster one was.
    const old = halo.anim.effect.getTiming().duration
    const share = ((halo.anim.currentTime ?? 0) % old) / old
    halo.anim.effect.setKeyframes(frames)
    halo.anim.effect.updateTiming({ duration: period })
    halo.anim.currentTime = share * period
  }

  // A reader who asks for calm while the page is open gets it at once, not at the next step of each halo.
  calm.addEventListener('change', () => halos.forEach(pulse))

  function drop(card) {
    const halo = halos.get(card)
    if (!halo) return
    sight.unobserve(card)
    halo.anim?.cancel()
    halo.el.remove()
    card.classList.remove('warm')
    halos.delete(card)
  }

  function refresh() {
    const now = Date.now()
    const looks = new Map()
    for (const { el, at } of recent()) {
      const look = haloAt(now - at)
      if (look) looks.set(el, look)
    }
    for (const card of [...halos.keys()]) if (!looks.has(card)) drop(card)
    for (const [card, look] of looks) {
      let halo = halos.get(card)
      if (!halo) {
        halo = { el: make('span', 'halo'), look, strength: null, anim: null, seen: false }
        halos.set(card, halo)
        card.append(halo.el)
        card.classList.add('warm')
        sight.observe(card)
      }
      if (halo.strength === look.strength) continue
      halo.look = look
      halo.strength = look.strength
      halo.el.style.setProperty('--strength', String(look.strength))
      halo.el.style.setProperty('--age-hue', String(look.hue))
      pulse(halo)
    }
    if (halos.size && !timer) timer = setInterval(refresh, STEP_MS)
    if (!halos.size) {
      clearInterval(timer)
      timer = null
    }
  }

  function clear() {
    for (const card of [...halos.keys()]) drop(card)
  }

  return { refresh, drop, clear }
}
