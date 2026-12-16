import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { ArrowRight, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useReveal } from '../animations/scrollAnimations'
import { MORE_SERVICES, SERVICES, type Service } from '../content/site'
import { hasWebGL } from '../lib/device'
import { dive } from '../lib/dive'

type Props = { onEnquire: (subject: string) => void }

function ServicePanel({ service, index, onEnquire }: { service: Service; index: number } & Props) {
  const ref = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  useReveal(ref)
  const right = index % 2 === 1
  const wake = () => (dive.activeService = index)
  const rest = () => {
    if (dive.activeService === index) dive.activeService = -1
  }
  return (
    <article
      ref={ref}
      data-station={`service-${index}`}
      onPointerEnter={wake}
      onPointerLeave={rest}
      onFocus={wake}
      onBlur={rest}
      className="relative flex min-h-svh flex-col justify-end px-gutter py-16 md:py-24 lg:justify-center"
    >
      {!hasWebGL && (
        <img
          src={`/fallback/service-${index}.webp`}
          alt=""
          loading="lazy"
          className={`absolute top-6 left-1/2 h-[46svh] -translate-x-1/2 mask-[radial-gradient(closest-side,#000_62%,transparent)] mix-blend-screen lg:inset-y-0 lg:my-auto lg:h-auto lg:w-[46%] lg:translate-x-0 ${right ? 'lg:left-gutter' : 'lg:right-gutter lg:left-auto'}`}
        />
      )}
      <div className={`relative w-full lg:w-[44%] ${right ? 'lg:ml-auto' : ''}`}>
        <p
          data-reveal
          aria-hidden
          className="text-[clamp(6rem,15vw,15rem)] leading-[0.8] font-bold tracking-[-0.07em] text-transparent [-webkit-text-stroke:1.5px_rgb(114_232_227/0.55)]"
        >
          {String(index + 1).padStart(2, '0')}
        </p>
        <h3 data-split className="mt-6 text-heading">
          {service.name}
        </h3>
        <p data-reveal className="mt-5 max-w-[36ch] text-lead text-foam/90">
          {service.line}
        </p>
        <button
          data-reveal
          type="button"
          aria-expanded={open}
          aria-controls={`service-detail-${index}`}
          onClick={() => setOpen(!open)}
          className="group mt-7 inline-flex items-center gap-4 py-2 font-semibold"
        >
          <span className="grid size-11 place-items-center rounded-full text-glow ring-1 ring-glow/50 transition-colors duration-300 group-hover:bg-glow group-hover:text-abyss">
            <Plus size={18} aria-hidden className={`transition-transform duration-500 ease-out-expo ${open ? 'rotate-45' : ''}`} />
          </span>
          {open ? 'Show less' : 'Learn more'}
          <span className="sr-only"> about {service.name}</span>
        </button>
        <div id={`service-detail-${index}`}>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="max-w-[46ch] pt-5 text-mist">
                  <p>{service.detail}</p>
                  <ul className="mt-5 grid grid-cols-2 gap-x-6 border-t border-foam/15">
                    {service.includes.map((item) => (
                      <li key={item} className="border-b border-foam/15 py-2.5 text-foam">
                        {item}
                      </li>
                    ))}
                  </ul>
                  <a href="#contact" onClick={() => onEnquire(service.name)} className="link mt-5 inline-flex items-center gap-2 py-1 font-semibold text-glow">
                    Talk to us about this <ArrowRight size={17} aria-hidden />
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  )
}

export function Services({ onEnquire }: Props) {
  const intro = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLDivElement>(null)
  useReveal(intro)
  useReveal(more)
  return (
    <MotionConfig reducedMotion="user">
      <section id="services">
        <div ref={intro} className="px-gutter pt-24 pb-10 md:text-center">
          <h2 data-split className="text-title uppercase md:mx-auto">
            Explore the ecosystem
          </h2>
          <p data-reveal className="mt-6 max-w-[52ch] text-lead text-foam/90 md:mx-auto">
            Strategy, creative, marketing, and content all under one roof, working toward one goal: your growth.
          </p>
        </div>
        {SERVICES.map((service, i) => (
          <ServicePanel key={service.name} service={service} index={i} onEnquire={onEnquire} />
        ))}
        <div ref={more} className="px-gutter py-20">
          <ul className="grid gap-x-12 gap-y-8 border-t border-foam/20 pt-10 md:grid-cols-3">
            {MORE_SERVICES.map((s) => (
              <li data-reveal key={s.name}>
                <h3 className="text-2xl tracking-tight">{s.name}</h3>
                <p className="mt-3 max-w-[32ch] text-mist">{s.line}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </MotionConfig>
  )
}
