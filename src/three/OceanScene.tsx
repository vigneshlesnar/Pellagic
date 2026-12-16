import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Color, HalfFloatType, MathUtils, WebGLRenderTarget, type Group } from 'three'
import { prefersReducedMotion, quality } from '../lib/device'
import { FLOOR, STATIONS, dive } from '../lib/dive'
import { FishSchool } from './FishSchool'
import { Jellyfish } from './Jellyfish'
import { OceanLighting } from './OceanLighting'
import { Particles } from './Particles'
import { Trench } from './Trench'
import { ocean } from './ocean'
import { serviceVisuals } from './services'

const SETTINGS = {
  high: { dpr: 1.75, particles: 2800, shafts: 7, fish: 320, detail: 1 },
  low: { dpr: 1.35, particles: 750, shafts: 3, fish: 110, detail: 0.4 },
}[quality]

/** A fixed moment in the animation, used when the visitor prefers reduced motion. */
const STILL = 14

const FOG_STOPS: [number, Color][] = [
  [0, new Color('#05384e')],
  [0.14, new Color('#052a40')],
  [0.4, new Color('#03182b')],
  [1, new Color('#020d1a')],
]

function setFog(depth: number) {
  for (let i = 1; i < FOG_STOPS.length; i++) {
    const [a, ca] = FOG_STOPS[i - 1]
    const [b, cb] = FOG_STOPS[i]
    if (depth <= b) {
      ocean.uFog.value.lerpColors(ca, cb, (depth - a) / (b - a))
      return
    }
  }
}

/** Advances time, sinks the camera and keeps every shared uniform up to date. */
function Diver() {
  const { camera, invalidate, size } = useThree()

  useEffect(() => {
    ocean.uViewHeight.value = size.height
  }, [size])

  useEffect(() => {
    camera.position.y = dive.targetY
  }, [camera])

  useEffect(() => {
    if (!prefersReducedMotion) return
    const redraw = () => invalidate()
    window.addEventListener('scroll', redraw, { passive: true })
    window.addEventListener('resize', redraw)
    return () => {
      window.removeEventListener('scroll', redraw)
      window.removeEventListener('resize', redraw)
    }
  }, [invalidate])

  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const p = camera.position
    if (prefersReducedMotion) {
      ocean.uTime.value = STILL
      p.set(0, dive.targetY, 9)
    } else {
      ocean.uTime.value += dt
      const t = ocean.uTime.value
      const px = dive.pointerX
      const py = dive.pointerY
      p.x = MathUtils.damp(p.x, px * 0.75 + Math.sin(t * 0.19) * 0.12, 2.2, dt)
      p.y = MathUtils.damp(p.y, dive.targetY + py * 0.35 + Math.sin(t * 0.31) * 0.08, 5, dt)
      p.z = 9
      const sink = MathUtils.clamp((dive.targetY - p.y) * 0.045, -0.2, 0.2)
      camera.rotation.x = MathUtils.damp(camera.rotation.x, sink + py * 0.025, 3, dt)
      camera.rotation.y = MathUtils.damp(camera.rotation.y, p.x * 0.055, 3, dt)
      camera.rotation.z = Math.sin(t * 0.14) * 0.006
      /* The pointer carries a lamp that lights snow and rock around it. */
      const halfHeight = Math.tan(MathUtils.degToRad(21)) * 8
      const lamp = ocean.uLamp.value
      lamp.x = MathUtils.damp(lamp.x, p.x + (px * halfHeight * size.width) / size.height, 6, dt)
      lamp.y = MathUtils.damp(lamp.y, p.y + py * halfHeight, 6, dt)
      lamp.z = 1
    }
    const depth = MathUtils.clamp(p.y / FLOOR, 0, 1)
    ocean.uDepth.value = depth
    ocean.uPixelRatio.value = gl.getPixelRatio()
    setFog(depth)
  }, -1)
  return null
}

function HeroJellyfish() {
  const { width, height } = useThree((s) => s.viewport)
  const portrait = width < height
  return (
    <Jellyfish
      position={portrait ? [width * 0.16, 1.45, 0] : [Math.min(2.5, width * 0.21), 1.05, 0]}
      scale={portrait ? 0.92 : 1.62}
      rotation={[0.2, 0, portrait ? -0.16 : -0.24]}
      strength={quality === 'low' ? 0.72 : 1}
    />
  )
}

type Distant = { position: [number, number, number]; scale: number; phase: number; strength: number }
const DISTANT: Distant[] = [
  { position: [-4.6, 1.9, -7], scale: 0.62, phase: 3.1, strength: 0.75 },
  { position: [5.4, -8.5, -6], scale: 0.75, phase: 5.7, strength: 0.8 },
  { position: [-4.2, -24.5, -4], scale: 0.7, phase: 8.2, strength: 0.9 },
  { position: [3.4, -90, -5], scale: 0.65, phase: 2.3, strength: 1 },
  { position: [3.4, STATIONS.packages + 2.6, -4], scale: 0.6, phase: 6.4, strength: 1 },
  { position: [3.6, STATIONS.packages - 7.6, -4.5], scale: 0.8, phase: 9.6, strength: 1 },
]

function ServiceVisual({ index }: { index: number }) {
  const group = useRef<Group>(null)
  const active = useMemo(() => ({ value: 0 }), [])
  const { width, height } = useThree((s) => s.viewport)
  const portrait = width < height * 1.05
  const Visual = serviceVisuals[index]
  const y = STATIONS[`service-${index}`]
  const x = portrait ? 0 : Math.min(2.75, width * 0.235) * (index % 2 ? -1 : 1)
  useFrame(({ camera }, delta) => {
    if (!group.current) return
    group.current.visible = Math.abs(camera.position.y - y) < 8.5
    const target = dive.activeService === index ? 1 : 0
    if (prefersReducedMotion) {
      active.value = target
      return
    }
    active.value = MathUtils.damp(active.value, target, 4, Math.min(delta, 0.05))
    group.current.rotation.set(-dive.pointerY * 0.14, dive.pointerX * 0.28, 0)
  })
  return (
    <group ref={group} position={[x, y + (portrait ? 1.65 : 0), 0]} scale={portrait ? Math.min(0.74, width * 0.185) : Math.min(1, width * 0.092)}>
      <Visual active={active} detail={SETTINGS.detail} />
    </group>
  )
}

/**
 * Compiles every shader in the dive up front, including those still far below,
 * then tells the page to fade the water in. Without this the first scroll
 * past each object would stutter.
 */
function Ready({ onReady, effects }: { onReady: () => void; effects: boolean }) {
  const { gl, scene, camera, invalidate } = useThree()
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    /* Programs differ between drawing to the screen and to the effects buffer. */
    const target = effects ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null
    gl.setRenderTarget(target)
    const compiled = gl.compileAsync(scene, camera)
    gl.setRenderTarget(null)
    const finish = () => {
      target?.dispose()
      invalidate()
      onReady()
    }
    compiled.then(finish, finish)
  }, [gl, scene, camera, invalidate, onReady, effects])
  return null
}

export default function OceanScene({ onReady }: { onReady: () => void }) {
  const [effects, setEffects] = useState(quality === 'high')
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, SETTINGS.dpr))
  /* Under load, trade sharpness first (water hides it well), then the glow. */
  const easeOff = () => (dpr > 0.7 ? setDpr(Math.max(0.7, dpr - 0.25)) : setEffects(false))
  return (
    <Canvas
      flat
      dpr={dpr}
      frameloop={prefersReducedMotion ? 'demand' : 'always'}
      camera={{ fov: 42, position: [0, 0, 9], near: 0.1, far: 60 }}
      gl={{ antialias: quality === 'low', powerPreference: 'high-performance', stencil: false }}
    >
      {!prefersReducedMotion && (
        <PerformanceMonitor bounds={() => [42, 1000]} onDecline={easeOff} />
      )}
      <Diver />
      <OceanLighting shafts={SETTINGS.shafts} />
      <Particles count={SETTINGS.particles} />
      <HeroJellyfish />
      {DISTANT.map((jelly) => (
        <Jellyfish key={jelly.phase} detail="distant" {...jelly} />
      ))}
      <FishSchool count={SETTINGS.fish} />
      {serviceVisuals.map((_, i) => (
        <ServiceVisual key={i} index={i} />
      ))}
      <Trench detail={SETTINGS.detail} />
      {effects && (
        <EffectComposer multisampling={2} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.75} luminanceThreshold={0.22} luminanceSmoothing={0.5} radius={0.72} />
          <Vignette offset={0.25} darkness={0.62} />
        </EffectComposer>
      )}
      <Ready onReady={onReady} effects={effects} />
    </Canvas>
  )
}
