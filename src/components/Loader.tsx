import { gsap } from 'gsap'
import { useEffect, useRef, useState } from 'react'
import logo from '../assets/pellagic-logo.png'
import { prefersReducedMotion } from '../lib/device'

const FILL_MS = 1900
/** Never hold the page back longer than this, whatever the connection. */
const GIVE_UP_MS = 8000

/* Two identical wavelengths, so sliding by half the width loops without a seam. */
const WAVE = 'M0 14 Q 25 0 50 14 T 100 14 T 150 14 T 200 14 V 200 H 0 Z'

const Wave = ({ className }: { className: string }) => (
  <svg viewBox="0 0 200 200" preserveAspectRatio="none" className={`absolute top-0 left-0 h-full w-[200%] ${className}`}>
    <path d={WAVE} />
  </svg>
)

type Props = {
  /** True once the ocean is ready to be seen. */
  ready: boolean
  /** Called as the water starts to clear, so the hero can begin. */
  onEnter: () => void
}

/**
 * Water rises through the logo while the ocean loads. When both are done, the
 * surface sweeps up past the camera and the logo settles into the navbar.
 */
export function Loader({ ready, onEnter }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const curtain = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const water = useRef<HTMLDivElement>(null)
  const [filled, setFilled] = useState(prefersReducedMotion)
  const [expired, setExpired] = useState(false)
  const [gone, setGone] = useState(false)
  const leave = filled && (ready || expired)

  useEffect(() => {
    const timer = window.setTimeout(() => setExpired(true), GIVE_UP_MS)
    if (prefersReducedMotion) return () => clearTimeout(timer)
    /* Runs on the compositor, so it stays smooth while shaders compile. */
    const rise = water.current!.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(-12%)' }], {
      duration: FILL_MS,
      easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)',
      fill: 'both',
    })
    rise.onfinish = () => setFilled(true)
    return () => {
      clearTimeout(timer)
      rise.cancel()
    }
  }, [])

  useEffect(() => {
    if (!leave) return
    onEnter()
    const finish = () => setGone(true)
    if (prefersReducedMotion) {
      const timer = window.setTimeout(finish, 50)
      return () => clearTimeout(timer)
    }
    const home = document.querySelector<HTMLImageElement>('header img')
    const to = home?.getBoundingClientRect()
    const from = mark.current!.getBoundingClientRect()
    const atSurface = !!to && window.scrollY < window.innerHeight * 0.5
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish })
      tl.to(curtain.current, { yPercent: -125, duration: 1.5, ease: 'power3.inOut' }, 0)
      if (atSurface) {
        gsap.set(home, { autoAlpha: 0 })
        tl.to(
          mark.current,
          { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width, transformOrigin: '0 0', duration: 1.35, ease: 'expo.inOut' },
          0.05,
        )
        tl.set(home, { autoAlpha: 1 })
      } else {
        tl.to(mark.current, { autoAlpha: 0, y: -60, duration: 0.7, ease: 'power2.in' }, 0)
      }
    }, root)
    return () => {
      ctx.revert()
      if (home) gsap.set(home, { clearProps: 'opacity,visibility' })
    }
  }, [leave, onEnter])

  if (gone) return null
  return (
    <div ref={root} role="status" className={`fixed inset-0 z-[60] overflow-hidden ${leave ? 'pointer-events-none' : ''}`}>
      <span className="sr-only">Loading Pellagic</span>
      <div ref={curtain} aria-hidden className="absolute inset-x-0 top-0 h-full">
        <div className="h-full bg-linear-to-b from-abyss to-navy" />
        {/* The surface itself, hanging just below the fold until the curtain lifts. */}
        <svg viewBox="0 0 200 20" preserveAspectRatio="none" className="absolute top-[calc(100%-3px)] h-[16vh] w-full">
          <path d="M0 1.5 H200 V9 Q175 22 150 11 T100 11 T50 11 T0 9 Z" fill="var(--color-glow)" opacity="0.35" />
          <path d="M0 0 H200 V6 Q175 18 150 8 T100 8 T50 8 T0 6 Z" fill="var(--color-navy)" />
        </svg>
      </div>
      <div aria-hidden className="absolute inset-0 grid place-items-center">
        <div ref={mark} className="relative aspect-475/141 w-[min(64vw,27rem)]">
          <img src={logo} alt="" className={`h-full w-full brightness-0 invert ${prefersReducedMotion ? '' : 'opacity-15'}`} />
          {!prefersReducedMotion && (
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ mask: `url(${logo}) center / 100% 100% no-repeat`, WebkitMask: `url(${logo}) center / 100% 100% no-repeat` }}
            >
              <div ref={water} className="absolute inset-x-0 top-0 h-[150%]" style={{ transform: 'translateY(100%)' }}>
                <Wave className="-translate-y-[9%] animate-[wash_1.5s_linear_infinite_reverse] fill-cyan" />
                <Wave className="animate-[wash_2.1s_linear_infinite] fill-foam" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
