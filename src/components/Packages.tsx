import { ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import { useReveal } from '../animations/scrollAnimations'
import { PACKAGES } from '../content/site'

/* Each package starts lower than the last: the deeper the dive, the deeper the card. */
const DEPTH = { coastal: 'xl:mt-0', abyss: 'xl:mt-20', trench: 'xl:mt-40', custom: 'xl:mt-60' }

export function Packages({ onEnquire }: { onEnquire: (subject: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  return (
    <section ref={ref} id="packages" data-station="packages" className="px-gutter py-32">
      <div className="xl:mb-[-5rem]">
        <h2 data-split className="text-title uppercase">
          Choose <br className="hidden md:block" />
          your depth
        </h2>
        <p data-reveal className="mt-6 max-w-[44ch] text-lead text-foam/90 xl:max-w-[30ch]">
          Your goals, your market, your growth stage, none of it is generic. So neither is our approach.
        </p>
      </div>
      <ul className="mt-14 grid gap-4 md:grid-cols-2 xl:mt-40 xl:grid-cols-4">
        {PACKAGES.map((p) => {
          const light = p.id === 'coastal'
          return (
            <li data-reveal key={p.id} className={DEPTH[p.id]}>
              <a
                href="#contact"
                onClick={() => onEnquire(p.name)}
                className={`water water-${p.id} group flex min-h-[27rem] flex-col rounded-sm p-6 transition-transform duration-700 ease-out-expo hover:-translate-y-2 xl:min-h-[33rem] xl:p-7`}
              >
                <h3 className="text-[clamp(1.9rem,2.3vw,2.6rem)]">{p.name}</h3>
                <p className={`mt-3 font-medium ${light ? '' : 'text-foam/85'}`}>{p.kind}</p>
                {p.deliverables.length > 0 && (
                  <ul className="mt-6 space-y-2 text-[0.9375rem]">
                    {p.deliverables.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-auto pt-10">
                  <p className={`max-w-[24ch] ${light ? '' : 'text-foam/85'}`}>{p.water}</p>
                  <p className="mt-6 flex flex-wrap items-baseline gap-x-2 border-t border-current/25 pt-5">
                    <span className="text-[clamp(1.9rem,2.5vw,2.75rem)] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap tabular-nums">
                      {p.price ?? 'Custom pricing'}
                    </span>
                    {p.price && <span>/ month</span>}
                  </p>
                  <p className="mt-6 flex items-center justify-between font-semibold">
                    {p.price ? 'Choose this depth' : 'Plan your voyage'}
                    <ArrowRight size={20} aria-hidden className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5" />
                  </p>
                </div>
              </a>
            </li>
          )
        })}
      </ul>
      <p data-reveal className="mt-12 max-w-[56ch] text-mist">
        What each retainer covers is shaped around what your business actually needs. We agree the scope with you before anything begins.
      </p>
    </section>
  )
}
