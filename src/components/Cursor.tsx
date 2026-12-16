import { gsap } from 'gsap'
import { useEffect, useRef } from 'react'
import { hasFinePointer, prefersReducedMotion } from '../lib/device'

/** A trailing halo. The system cursor stays visible, so nothing about aiming changes. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const enabled = hasFinePointer && !prefersReducedMotion
  useEffect(() => {
    const el = ref.current
    if (!el) return
    gsap.set(el, { xPercent: -50, yPercent: -50, autoAlpha: 0 })
    const x = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3' })
    const y = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3' })
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const target = e.target as Element
      const typing = !!target.closest?.('input, textarea')
      const action = !!target.closest?.('a, button')
      x(e.clientX)
      y(e.clientY)
      gsap.to(el, { autoAlpha: typing ? 0 : 1, scale: action ? 1.7 : 1, duration: 0.4, overwrite: 'auto' })
    }
    const leave = () => gsap.to(el, { autoAlpha: 0, duration: 0.3 })
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])
  if (!enabled) return null
  return (
    <div
      ref={ref}
      aria-hidden
      className="invisible pointer-events-none fixed top-0 left-0 z-50 size-9 rounded-full bg-[radial-gradient(closest-side,transparent_55%,rgb(114_232_227/0.28))] ring-1 ring-glow/60"
    />
  )
}
