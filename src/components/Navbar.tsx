import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { pauseScroll, resumeScroll } from '../animations/scrollAnimations'
import logo from '../assets/pellagic-logo.png'
import { NAV } from '../content/site'

/** The existing logo, knocked out to a single foam tone so it sits in dark water. */
export const Logo = ({ className = 'h-9' }: { className?: string }) => (
  <img src={logo} alt="Pellagic" width={475} height={141} className={`${className} w-auto brightness-0 invert`} />
)

/** Only Chromium can bend the page through an SVG filter; others get the same glass without the ripple. */
const canRefract = 'userAgentData' in navigator

/** A sheet of water behind the bar: it blurs, bends and darkens whatever passes beneath. */
const WaterGlass = ({ shown }: { shown: boolean }) => (
  <div aria-hidden className={`water-glass ${canRefract ? 'water-glass-refract' : ''} ${shown ? 'opacity-100' : 'opacity-0'}`}>
    {canRefract && (
      <svg className="absolute h-0 w-0">
        <filter id="water-refraction" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves="2" seed="7" result="ripple" />
          <feDisplacementMap in="SourceGraphic" in2="ripple" scale="70" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
    )}
  </div>
)

export function Navbar() {
  const [hidden, setHidden] = useState(false)
  /* Past the very top, page content passes underneath, so the bar needs a backing. */
  const [backed, setBacked] = useState(false)
  const [current, setCurrent] = useState('')
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setBacked(y > 8)
      if (Math.abs(y - last) < 6) return
      setHidden(y > last && y > window.innerHeight * 0.5)
      last = y
    }
    setBacked(last > 8)
    window.addEventListener('scroll', onScroll, { passive: true })

    const sections = NAV.map((n) => document.querySelector(n.href)).filter((el) => el !== null)
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const href = `#${e.target.id}`
          setCurrent((c) => (e.isIntersecting ? href : c === href ? '' : c))
        }),
      { rootMargin: '-49% 0px -50% 0px' },
    )
    sections.forEach((s) => observer.observe(s))
    return () => {
      window.removeEventListener('scroll', onScroll)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!open) return
    menu.current?.showModal()
    pauseScroll()
    return resumeScroll
  }, [open])

  return (
    <MotionConfig reducedMotion="user">
      <motion.header
        className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between px-gutter transition-[padding] duration-300 ${backed ? 'py-3' : 'py-6'}`}
        initial={false}
        animate={{ y: hidden ? '-110%' : 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        onFocusCapture={() => setHidden(false)}
      >
        <WaterGlass shown={backed} />
        <a href="#top" aria-label="Pellagic, back to the surface">
          <Logo />
        </a>
        <nav aria-label="Main" className="hidden items-center gap-9 text-[0.9375rem] md:flex">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="link py-2" aria-current={current === item.href ? 'true' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <button type="button" onClick={() => setOpen(true)} className="-mr-3 px-3 py-3 font-medium md:hidden" aria-haspopup="dialog">
          Menu
        </button>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.dialog
            ref={menu}
            aria-label="Menu"
            onClose={() => setOpen(false)}
            className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-navy/95 text-foam"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex h-full flex-col px-gutter py-6">
              <div className="flex items-center justify-between">
                <Logo />
                <button type="button" onClick={() => setOpen(false)} className="-mr-3 p-3" aria-label="Close menu">
                  <X aria-hidden />
                </button>
              </div>
              <nav aria-label="Mobile" className="my-auto flex flex-col gap-2">
                {NAV.map((item, i) => (
                  <motion.a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      resumeScroll()
                      setOpen(false)
                    }}
                    className="py-2 text-5xl font-semibold tracking-tight"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {item.label}
                  </motion.a>
                ))}
              </nav>
            </div>
          </motion.dialog>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
