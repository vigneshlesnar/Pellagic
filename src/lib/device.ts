export type Quality = 'low' | 'high'

const query = (q: string) => window.matchMedia(q).matches

export const prefersReducedMotion = query('(prefers-reduced-motion: reduce)')
export const hasFinePointer = query('(hover: hover) and (pointer: fine)')

/** `?quality=low|high` overrides detection, `?webgl=off` shows the static fallback. */
const params = new URLSearchParams(window.location.search)

function detectQuality(): Quality {
  const forced = params.get('quality')
  if (forced === 'low' || forced === 'high') return forced
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
  const small = Math.min(window.innerWidth, window.innerHeight) < 700
  return !hasFinePointer || small || memory <= 4 || navigator.hardwareConcurrency <= 4 ? 'low' : 'high'
}

function detectWebGL(): boolean {
  if (params.get('webgl') === 'off') return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

export const quality = detectQuality()
export const hasWebGL = detectWebGL()
