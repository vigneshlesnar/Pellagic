import { ArrowDown, ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import { useReveal } from '../animations/scrollAnimations'
import { ButtonLink } from './Button'

export function Hero({ entered }: { entered: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref, entered)
  return (
    <section ref={ref} id="top" data-station="hero" className="relative flex min-h-svh flex-col justify-end px-gutter pt-28 pb-8 md:pb-10">
      <p data-reveal data-delay="0.5" className="mb-5 text-sm font-medium tracking-[0.04em] text-glow md:text-base">
        DIGITAL &amp; CREATIVE GROWTH AGENCY
      </p>
      <h1 data-split data-delay="0.15" className="text-hero leading-[0.86] font-bold tracking-[-0.055em] uppercase">
        Depth over <br />
        noise.
      </h1>
      <div className="mt-8 flex flex-col gap-8 md:mt-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p data-reveal data-delay="0.7" className="max-w-[34ch] text-lead text-foam/90">
            We dive deeper into your marketing so your brand can rise higher.
          </p>
          <div data-reveal className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="#about" arrow="down">
              EXPLORE THE DEPTHS <ArrowDown size={18} aria-hidden />
            </ButtonLink>
            <ButtonLink href="#contact" variant="secondary">
              START YOUR EXPEDITION <ArrowRight size={18} aria-hidden />
            </ButtonLink>
          </div>
        </div>
        <a href="#about" className="hidden items-center gap-4 self-end text-sm font-medium tracking-[0.04em] md:flex">
          DIVE DEEPER
          <span aria-hidden className="block h-16 w-px overflow-hidden bg-foam/25">
            <span className="block h-full w-full animate-[sink_2.6s_var(--ease-out-expo)_infinite] bg-glow" />
          </span>
        </a>
      </div>
    </section>
  )
}
