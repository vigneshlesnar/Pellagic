/**
 * The dive: one shared, mutable description of where the visitor is in the
 * ocean. The DOM writes to it, the 3D scene reads from it every frame, and
 * neither causes the other to re-render.
 */

/** World-space camera height for each `data-station` element on the page. */
export const STATIONS: Record<string, number> = {
  hero: 0,
  about: -16,
  'service-0': -32,
  'service-1': -42,
  'service-2': -52,
  'service-3': -62,
  'service-4': -72,
  'service-5': -82,
  work: -97,
  packages: -114,
  contact: -131,
}
export const FLOOR = STATIONS.contact

/** How far the camera keeps sinking while a section taller than the screen scrolls by. */
const DRIFT = 2.4

export const dive = {
  /** Where the camera should be, in world units. */
  targetY: 0,
  /** 0 at the surface, 1 on the sea floor. */
  depth: 0,
  pointerX: 0,
  pointerY: 0,
  /** Index of the service being hovered or focused, or -1. */
  activeService: -1,
}

type Knot = { scroll: number; y: number }
let knots: Knot[] = []

/** Re-reads where each section sits on the page, so the dive always matches the layout. */
export function measureDive() {
  const vh = window.innerHeight
  const max = document.documentElement.scrollHeight - vh
  const next: Knot[] = []
  document.querySelectorAll<HTMLElement>('[data-station]').forEach((el) => {
    const y = STATIONS[el.dataset.station!]
    if (y === undefined) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const overflow = el.offsetHeight - vh
    if (overflow > vh * 0.25) {
      next.push({ scroll: top, y: y + DRIFT / 2 }, { scroll: top + overflow, y: y - DRIFT / 2 })
    } else {
      next.push({ scroll: top + overflow / 2, y })
    }
  })
  knots = next.map((k) => ({ ...k, scroll: Math.min(Math.max(k.scroll, 0), max) }))
  updateDive()
}

export function updateDive() {
  if (!knots.length) return
  const s = window.scrollY
  let y = knots[knots.length - 1].y
  if (s <= knots[0].scroll) y = knots[0].y
  else {
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1]
      const b = knots[i]
      if (s <= b.scroll) {
        const t = (s - a.scroll) / Math.max(1, b.scroll - a.scroll)
        y = a.y + (b.y - a.y) * (t * t * (3 - 2 * t))
        break
      }
    }
  }
  dive.targetY = y
  dive.depth = Math.min(1, Math.max(0, y / FLOOR))
}
