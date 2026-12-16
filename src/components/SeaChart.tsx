import { useEffect, useRef } from 'react'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'

const LEVELS = 15

/** Seeded so each chart is stable between visits. */
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

/** A generated sea-floor contour chart, used where a project has no photograph. */
function draw(canvas: HTMLCanvasElement, seed: number) {
  const { clientWidth: w, clientHeight: h } = canvas
  if (!w || !h) return
  const ratio = Math.min(window.devicePixelRatio, 2)
  canvas.width = w * ratio
  canvas.height = h * ratio
  const ctx = canvas.getContext('2d')!
  ctx.scale(ratio, ratio)

  const noise = new SimplexNoise({ random: random(seed * 7919 + 13) })
  const cell = 7
  const cols = Math.ceil(w / cell) + 1
  const rows = Math.ceil(h / cell) + 1
  const field = new Float32Array(cols * rows)
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const u = (x * cell) / 430
      const v = (y * cell) / 430
      const ridge = 1 - Math.abs(noise.noise(u * 0.7 + 3, v * 1.1))
      field[y * cols + x] = noise.noise(u, v) * 0.5 + noise.noise(u * 2.2, v * 2.2) * 0.2 + ridge * 0.55
    }

  const at = (a: number, b: number, level: number) => (level - a) / (b - a || 1e-6)
  for (let l = 0; l < LEVELS; l++) {
    const level = -0.4 + (l / LEVELS) * 1.5
    const major = l % 5 === 0
    const k = l / LEVELS
    ctx.beginPath()
    for (let y = 0; y < rows - 1; y++)
      for (let x = 0; x < cols - 1; x++) {
        const i = y * cols + x
        const a = field[i]
        const b = field[i + 1]
        const c = field[i + cols + 1]
        const d = field[i + cols]
        const hits: [number, number][] = []
        if (a > level !== b > level) hits.push([x + at(a, b, level), y])
        if (b > level !== c > level) hits.push([x + 1, y + at(b, c, level)])
        if (c > level !== d > level) hits.push([x + 1 - at(c, d, level), y + 1])
        if (d > level !== a > level) hits.push([x, y + 1 - at(d, a, level)])
        for (let p = 0; p + 1 < hits.length; p += 2) {
          ctx.moveTo(hits[p][0] * cell, hits[p][1] * cell)
          ctx.lineTo(hits[p + 1][0] * cell, hits[p + 1][1] * cell)
        }
      }
    ctx.strokeStyle = `rgba(${Math.round(k * 130)}, ${Math.round(150 + k * 90)}, ${Math.round(180 + k * 55)}, ${(major ? 0.95 : 0.42) * (0.4 + k * 0.6)})`
    ctx.lineWidth = major ? 1.4 : 0.9
    ctx.stroke()
  }
}

export function SeaChart({ seed, className = '' }: { seed: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    let timer = 0
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(() => draw(canvas, seed), 80)
    })
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [seed])
  return <canvas ref={ref} aria-hidden className={className} />
}
