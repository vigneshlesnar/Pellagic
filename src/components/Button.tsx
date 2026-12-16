import type { ComponentProps, PointerEvent } from 'react'

const trackEntry = (e: PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`)
  e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`)
}

type Look = { variant?: 'primary' | 'secondary'; arrow?: 'right' | 'down' }

export const ButtonLink = ({ variant = 'primary', arrow = 'right', className = '', ...props }: ComponentProps<'a'> & Look) => (
  <a className={`btn btn-${variant} ${className}`} data-arrow={arrow} onPointerEnter={trackEntry} onPointerLeave={trackEntry} {...props} />
)

export const Button = ({ variant = 'primary', arrow = 'right', className = '', ...props }: ComponentProps<'button'> & Look) => (
  <button className={`btn btn-${variant} ${className}`} data-arrow={arrow} onPointerEnter={trackEntry} onPointerLeave={trackEntry} {...props} />
)
