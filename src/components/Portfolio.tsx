import { ArrowRight, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { pauseScroll, resumeScroll, useReveal } from '../animations/scrollAnimations'
import { EXPEDITIONS, type Expedition } from '../content/site'
import { Button, ButtonLink } from './Button'
import { SeaChart } from './SeaChart'

const FRAMES = ['lg:col-span-12 min-h-[72svh]', 'lg:col-span-7 min-h-[56svh]', 'lg:col-span-5 min-h-[56svh]']

function Frame({ item, index, onOpen }: { item: Expedition; index: number; onOpen: () => void }) {
  const lead = index % 3 === 0
  /* The image leans away from the pointer, like something seen through water. */
  const lean = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--lx', `${((e.clientX - box.left) / box.width - 0.5) * -26}px`)
    e.currentTarget.style.setProperty('--ly', `${((e.clientY - box.top) / box.height - 0.5) * -26}px`)
  }
  const settle = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--lx', '0px')
    e.currentTarget.style.setProperty('--ly', '0px')
  }
  const visual = 'absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)] object-cover'
  return (
    <article
      data-reveal
      onPointerMove={lean}
      onPointerLeave={settle}
      className={`group relative flex flex-col justify-end overflow-hidden rounded-sm bg-abyss/15 ring-1 ring-glow/20 ${FRAMES[index % 3]}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 translate-x-(--lx) translate-y-(--ly) transition-transform duration-1000 ease-out-expo"
      >
        <div className="h-full w-full transition-transform duration-[1.6s] ease-out-expo group-hover:scale-[1.06]">
          {item.image ? (
            <img src={item.image} alt="" loading="lazy" className={visual} />
          ) : (
            <SeaChart seed={index + 3} className={`${visual} opacity-80 transition-opacity duration-700 group-hover:opacity-100`} />
          )}
        </div>
      </div>
      <div aria-hidden className="absolute inset-0 bg-linear-to-t from-abyss/95 via-abyss/35 via-45% to-transparent" />
      <div className={`relative p-6 md:p-10 ${lead ? 'lg:flex lg:items-end lg:justify-between lg:gap-12' : ''}`}>
        <div>
          {item.industry && <p className="mb-3 text-glow">{item.industry}</p>}
          <h3 className={lead ? 'text-title' : 'text-heading'}>{item.title}</h3>
        </div>
        <div className={lead ? 'mt-6 lg:mt-0 lg:shrink-0 lg:basis-[34ch]' : 'mt-5 max-w-[38ch]'}>
          <p className="text-lead text-foam/90">{item.summary}</p>
          {!!item.services?.length && <p className="mt-3 text-mist">{item.services.join(', ')}</p>}
          {item.caseStudy && (
            <Button type="button" variant="secondary" className="mt-6" aria-haspopup="dialog" onClick={onOpen}>
              View case study <ArrowRight size={18} aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

function CaseStudy({ item, onClose }: { item: Expedition; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
    pauseScroll()
    return resumeScroll
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby="case-title"
      data-lenis-prevent
      className="m-auto max-h-[88dvh] w-[min(52rem,calc(100%-2rem))] overflow-y-auto rounded-sm bg-navy text-foam ring-1 ring-glow/25"
    >
      <div className="p-6 md:p-12">
        <button type="button" onClick={() => ref.current?.close()} aria-label="Close case study" className="float-right -mt-2 -mr-2 p-3">
          <X aria-hidden />
        </button>
        <h3 id="case-title" className="text-heading">
          {item.title}
        </h3>
        <p className="mt-4 text-mist">{[item.industry, ...(item.services ?? [])].filter(Boolean).join(', ')}</p>
        {item.image && <img src={item.image} alt={item.title} className="mt-8 w-full" />}
        <div className="mt-8 max-w-[65ch] space-y-4 text-lead">
          {item.caseStudy?.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
    </dialog>
  )
}

export function Portfolio({ onEnquire }: { onEnquire: (subject: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  const [open, setOpen] = useState<Expedition | null>(null)
  useReveal(ref)
  return (
    <section ref={ref} id="work" data-station="work" className="px-gutter py-32">
      <h2 data-split className="text-hero leading-[0.88] font-bold tracking-[-0.055em] uppercase">
        Expeditions
      </h2>
      <p data-reveal className="mt-6 mb-16 text-lead text-foam/90">
        Diverse challenges. Proven solutions.
      </p>
      <div className="grid gap-5 lg:grid-cols-12">
        {EXPEDITIONS.map((item, i) => (
          <Frame key={item.title} item={item} index={i} onOpen={() => setOpen(item)} />
        ))}
      </div>
      <div data-reveal className="mt-12 flex flex-wrap items-center justify-between gap-6">
        <p className="max-w-[40ch] text-lead">Want to see work from your own industry? Ask us.</p>
        <ButtonLink href="#contact" variant="secondary" onClick={() => onEnquire('Relevant work')}>
          Ask about our work <ArrowRight size={18} aria-hidden />
        </ButtonLink>
      </div>
      {open && <CaseStudy item={open} onClose={() => setOpen(null)} />}
    </section>
  )
}
