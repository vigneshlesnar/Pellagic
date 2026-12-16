import { gsap } from 'gsap'
import { useEffect, useRef } from 'react'
import { dive } from '../lib/dive'

/** The Mariana Trench, give or take: the page bottoms out where the ocean does. */
const DEEPEST = 10935

/** A dive computer at the edge of the screen. Decorative, so hidden from assistive tech. */
export function DepthGauge() {
  const marker = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let shown = -1
    const update = () => {
      if (dive.depth === shown) return
      shown = dive.depth
      /* Eased so the sunlit zone passes slowly and the trench drops away. */
      const metres = Math.round(DEEPEST * dive.depth ** 1.6)
      marker.current!.style.top = `${dive.depth * 100}%`
      label.current!.textContent = `${metres.toLocaleString('en-IN')} m`
    }
    gsap.ticker.add(update)
    return () => gsap.ticker.remove(update)
  }, [])
  return (
    <div aria-hidden className="pointer-events-none fixed top-1/2 right-5 z-30 hidden h-[34vh] -translate-y-1/2 xl:block">
      <div className="h-full w-2 bg-[repeating-linear-gradient(rgb(233_245_245/0.4)_0_1px,transparent_1px_10%)]" />
      <div ref={marker} className="absolute right-0 flex -translate-y-1/2 items-center gap-1.5 text-xs whitespace-nowrap tabular-nums">
        <span ref={label} className="[writing-mode:vertical-rl]" />
        <span className="h-0.5 w-4 bg-glow" />
      </div>
    </div>
  )
}
