import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { useEffect, type RefObject } from 'react'
import { prefersReducedMotion } from '../lib/device'
import { dive, measureDive, updateDive } from '../lib/dive'

gsap.registerPlugin(ScrollTrigger, SplitText)

let lenis: Lenis | null = null

export const pauseScroll = () => lenis?.stop()
export const resumeScroll = () => lenis?.start()

/** Wires smooth scrolling, ScrollTrigger and the 3D dive to the same clock. */
export function useDiveScroll() {
  useEffect(() => {
    const onScroll = () => updateDive()
    window.addEventListener('scroll', onScroll, { passive: true })

    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measureDive)
    })
    observer.observe(document.body)
    measureDive()

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      dive.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      dive.pointerY = 1 - (e.clientY / window.innerHeight) * 2
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    let tick: ((time: number) => void) | undefined
    if (!prefersReducedMotion) {
      lenis = new Lenis({ lerp: 0.09, anchors: true })
      lenis.on('scroll', ScrollTrigger.update)
      tick = (time) => lenis?.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    }

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onPointer)
      observer.disconnect()
      cancelAnimationFrame(frame)
      if (tick) gsap.ticker.remove(tick)
      lenis?.destroy()
      lenis = null
    }
  }, [])
}

/**
 * Reveals inside one section:
 * - `data-split` headlines rise line by line from behind a mask
 * - `data-reveal` blocks surface gently, staggered when they share a parent
 *
 * Pass `active: false` to hold them back, as the hero does behind the loader.
 */
export function useReveal(scope: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    if (prefersReducedMotion || !active || !scope.current) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-split]').forEach((el) => {
        SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'split-line',
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 115,
              duration: 1.25,
              ease: 'expo.out',
              stagger: 0.11,
              delay: Number(el.dataset.delay ?? 0),
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            }),
        })
      })

      const groups = new Map<Element, HTMLElement[]>()
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        const key = el.parentElement!
        groups.set(key, [...(groups.get(key) ?? []), el])
      })
      groups.forEach((items) => {
        gsap.from(items, {
          y: 34,
          autoAlpha: 0,
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.09,
          delay: Number(items[0].dataset.delay ?? 0),
          scrollTrigger: { trigger: items[0], start: 'top 90%', once: true },
        })
      })
    }, scope)
    return () => ctx.revert()
  }, [scope, active])
}

/** Counts a number up the first time it is seen. */
export function countUp(el: HTMLElement, to: number, render: (n: number) => string) {
  if (prefersReducedMotion) return () => {}
  const state = { n: 0 }
  const tween = gsap.to(state, {
    n: to,
    duration: 1.8,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    onUpdate: () => {
      el.textContent = render(Math.round(state.n))
    },
  })
  return () => {
    tween.scrollTrigger?.kill()
    tween.kill()
  }
}
