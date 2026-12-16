import { useEffect, useRef } from 'react'
import { countUp, useReveal } from '../animations/scrollAnimations'
import { STATS, type Stat } from '../content/site'

function Figure({ stat }: { stat: Stat & { value: number } }) {
  const ref = useRef<HTMLSpanElement>(null)
  const { value, prefix = '', suffix = '' } = stat
  const text = (n: number) => `${prefix}${n}${suffix}`
  useEffect(() => (ref.current ? countUp(ref.current, value, text) : undefined), [value])
  return (
    <div className="flex flex-col-reverse justify-end gap-3">
      <dt className="max-w-[22ch] text-mist">{stat.label}</dt>
      <dd className="text-title leading-none font-semibold tracking-[-0.05em] tabular-nums">
        <span className="sr-only">{text(value)}</span>
        <span ref={ref} aria-hidden>
          {text(value)}
        </span>
      </dd>
    </div>
  )
}

export function About() {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  const stats = STATS.filter((s): s is Stat & { value: number } => s.value !== null)
  return (
    <section ref={ref} id="about" data-station="about" className="flex min-h-[130svh] flex-col justify-center px-gutter py-32">
      <h2 data-split className="max-w-[13ch] text-title uppercase">
        The best opportunities exist beneath the surface.
      </h2>
      <div className="mt-14 grid gap-14 md:mt-20 lg:grid-cols-12">
        <div className="space-y-5 text-lead text-foam/90 lg:col-span-5">
          <p data-reveal>At Pellagic, we believe the most powerful marketing ideas live in unexplored territory.</p>
          <p data-reveal>
            We are a digital and creative marketing agency that combines strategy, performance, content, design, video, and AI to uncover
            opportunities for ambitious brands.
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-16 gap-y-10 lg:col-span-6 lg:col-start-7">
          {stats.map((s) => (
            <Figure key={s.label} stat={s} />
          ))}
        </dl>
      </div>
    </section>
  )
}
