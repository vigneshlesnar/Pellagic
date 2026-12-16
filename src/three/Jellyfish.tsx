import { useFrame, type ThreeElements } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, type Group } from 'three'
import { oceanMaterial, seeded } from './ocean'

/** The bell's shape and heartbeat, shared by the bell and everything hanging from it. */
const BODY = /* glsl */ `
uniform float uPhase;
float beat(float t) { float s = fract(t * 0.27); return smoothstep(0.0, 0.26, s) * (1.0 - smoothstep(0.26, 1.0, s)); }
vec3 bell(float v, float phi, float t) {
  float th = v * 1.78;
  float c = beat(t - v * 0.45);
  float r = sin(th) * (1.06 - 0.24 * c * smoothstep(0.15, 1.0, v));
  r *= 1.0 + 0.035 * cos(phi * 16.0) * smoothstep(0.55, 1.0, v);
  r *= 1.0 + 0.03 * sin(phi * 3.0 + t * 0.6) * v;
  float y = cos(th) * (0.74 + 0.12 * c) + 0.10 * exp(-th * th * 3.0);
  y -= smoothstep(0.86, 1.0, v) * 0.024 * (1.0 + cos(phi * 32.0));
  return vec3(cos(phi) * r, y, sin(phi) * r);
}
`

function bellGeometry(around: number, down: number) {
  const pos = new Float32Array((around + 1) * (down + 1) * 3)
  const index: number[] = []
  for (let j = 0, k = 0; j <= down; j++)
    for (let i = 0; i <= around; i++, k += 3) pos.set([j / down, (i / around) * Math.PI * 2, 0], k)
  for (let j = 0; j < down; j++)
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i
      index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setIndex(index)
  return g
}

function strandGeometry(count: number, segments: number, kind: 'tentacle' | 'arm', rand: () => number) {
  const g = new InstancedBufferGeometry()
  const pos = new Float32Array((segments + 1) * 2 * 3)
  const index: number[] = []
  for (let i = 0; i <= segments; i++) {
    pos.set([i / segments, -1, 0, i / segments, 1, 0], i * 6)
    if (i < segments) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  }
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const length = kind === 'arm' ? 1.9 + rand() * 1.0 : 2.0 + rand() * 2.6
    seeds.set([((i + rand() * 0.5) / count) * Math.PI * 2, length, rand() * 6.28, rand()], i * 4)
  }
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4))
  g.setIndex(index)
  g.instanceCount = count
  return g
}

type Props = Omit<ThreeElements['group'], 'ref'> & { detail?: 'hero' | 'distant'; phase?: number; strength?: number }

export function Jellyfish({ detail = 'hero', phase = 0, strength = 1, ...props }: Props) {
  const group = useRef<Group>(null)
  const float = useRef<Group>(null)
  const hero = detail === 'hero'

  const parts = useMemo(() => {
    const rand = seeded(17 + Math.round(phase * 10))
    const uniforms = () => ({ uPhase: { value: phase }, uStrength: { value: strength } })

    const bellMaterial = oceanMaterial({
      blend: 'premultiplied',
      side: DoubleSide,
      uniforms: uniforms(),
      vertex: /* glsl */ `
        ${BODY}
        varying vec3 vN; varying vec3 vView; varying vec2 vP; varying float vBeat;
        void main() {
          float v = max(position.x, 0.004), phi = position.y, t = uTime + uPhase;
          vec3 p = bell(v, phi, t);
          vec3 a = bell(v + 0.01, phi, t) - p, b = bell(v, phi + 0.02, t) - p;
          vN = normalize(normalMatrix * cross(b, a));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vView = mv.xyz; vP = vec2(v, phi); vBeat = beat(t - v * 0.45);
          gl_Position = projectionMatrix * mv;
        }`,
      fragment: /* glsl */ `
        uniform float uStrength;
        varying vec3 vN; varying vec3 vView; varying vec2 vP; varying float vBeat;
        void main() {
          float v = vP.x, phi = vP.y;
          float facing = abs(dot(normalize(vN), normalize(-vView)));
          float rim = safePow(1.0 - facing, 2.6);
          float canal = safePow(abs(cos(phi * 8.0)), 60.0) * smoothstep(0.12, 0.4, v) * smoothstep(1.0, 0.9, v);
          float fine = safePow(abs(cos(phi * 32.0 + sin(v * 22.0) * 0.5)), 14.0) * smoothstep(0.45, 0.95, v);
          float freckle = smoothstep(0.72, 0.95, noise(vec2(phi * 22.0, v * 34.0))) * smoothstep(0.1, 0.5, v);
          float margin = smoothstep(0.93, 1.0, v);
          float gonad = smoothstep(0.09, 0.0, abs(v - 0.33 - 0.05 * cos(phi * 4.0))) * smoothstep(-0.2, 0.7, cos(phi * 4.0));
          float heart = exp(-v * v * 9.0);
          vec3 deep = vec3(0.002, 0.060, 0.125);
          vec3 glow = CYAN * rim * 0.62 + GLOW * canal * 0.20 + CYAN * fine * 0.13 + FOAM * freckle * 0.055
                    + GLOW * margin * (0.14 + vBeat * 0.42) + mix(GLOW, FOAM, 0.4) * gonad * 0.42
                    + GLOW * heart * (0.08 + vBeat * 0.16);
          float body = 0.20 + rim * 0.34;
          float fade = visibility(length(vView)) * uStrength;
          gl_FragColor = vec4((glow + deep * body) * fade, body * fade);
          #include <colorspace_fragment>
        }`,
    })

    const strandMaterial = (kind: 'tentacle' | 'arm') =>
      oceanMaterial({
        side: DoubleSide,
        uniforms: uniforms(),
        defines: kind === 'arm' ? { ARM: 1 } : {},
        vertex: /* glsl */ `
          attribute vec4 aSeed; ${BODY}
          varying float vT; varying float vSide; varying float vD; varying float vSeed;
          vec3 strand(float t) {
            float time = uTime + uPhase;
            float len = aSeed.y;
            #ifdef ARM
              vec3 p = vec3(cos(aSeed.x) * 0.15, 0.12, sin(aSeed.x) * 0.15);
              p.xz *= 1.0 + t * 1.6;
            #else
              vec3 p = bell(0.985, aSeed.x, time);
              p.xz *= 1.0 - 0.36 * t + 0.16 * beat(time - 0.5 - t * 1.4) * smoothstep(0.0, 0.25, t);
            #endif
            p.y -= t * len * (1.0 - 0.10 * beat(time - 0.3 - t));
            float lag = time * 0.75 - t * 2.6;
            p.x += (sin(lag + aSeed.z * 0.35) * 0.30 + sin(lag * 1.9 + aSeed.z) * 0.07) * t * len * 0.42;
            p.z += (cos(lag * 0.83 + aSeed.z * 0.35) * 0.22 + cos(lag * 2.3 + aSeed.z) * 0.06) * t * len * 0.42;
            return p;
          }
          void main() {
            float t = position.x, side = position.y;
            vec4 p = modelViewMatrix * vec4(strand(t), 1.0);
            vec4 q = modelViewMatrix * vec4(strand(t + 0.012), 1.0);
            vec3 across = normalize(cross(q.xyz - p.xyz, vec3(0.0, 0.0, 1.0)));
            float s = length(modelMatrix[0].xyz);
            #ifdef ARM
              float ruffle = sin(t * 46.0 + aSeed.z + side * 1.7 - uTime * 1.6) * 0.055 + sin(t * 19.0 - uTime) * 0.04;
              float w = (0.15 * (1.0 - t * 0.75) + ruffle * smoothstep(0.0, 0.2, t)) * smoothstep(0.0, 0.05, t);
              p.z += ruffle * side * s;
            #else
              float w = 0.0105 * (1.0 - t * 0.6);
            #endif
            p.xyz += across * side * w * s;
            vT = t; vSide = side; vD = -p.z; vSeed = aSeed.w;
            gl_Position = projectionMatrix * p;
          }`,
        fragment: /* glsl */ `
          uniform float uStrength; varying float vT; varying float vSide; varying float vD; varying float vSeed;
          void main() {
            /* Multisampling extrapolates past the edge of hair-thin ribbons, so clamp first. */
            float side = clamp(vSide, -1.0, 1.0);
            float tip = 1.0 - smoothstep(0.35, 1.0, vT);
            #ifdef ARM
              float frill = safePow(abs(side), 5.0) * 0.8 + 0.13;
              float a = frill * tip * smoothstep(0.0, 0.08, vT) * 0.72;
              vec3 col = mix(CYAN, FOAM, 0.35 * abs(side));
            #else
              float pulse = safePow(0.5 + 0.5 * sin(vT * 13.0 - uTime * 1.7 + vSeed * 20.0), 10.0);
              float a = tip * (0.16 + pulse * 0.75) * (1.0 - side * side * 0.6);
              vec3 col = mix(CYAN, GLOW, pulse);
            #endif
            gl_FragColor = vec4(col, a * visibility(vD) * uStrength);
            #include <colorspace_fragment>
          }`,
      })

    return {
      bell: bellGeometry(hero ? 160 : 64, hero ? 56 : 20),
      bellMaterial,
      tentacles: strandGeometry(hero ? 44 : 14, hero ? 72 : 26, 'tentacle', rand),
      tentacleMaterial: strandMaterial('tentacle'),
      arms: strandGeometry(hero ? 7 : 4, hero ? 110 : 36, 'arm', rand),
      armMaterial: strandMaterial('arm'),
    }
  }, [hero, phase, strength])

  useFrame(({ camera }) => {
    if (!group.current || !float.current) return
    group.current.visible = Math.abs(camera.position.y - group.current.position.y) < 15
    if (!group.current.visible) return
    const t = parts.bellMaterial.uniforms.uTime.value + phase
    float.current.position.y = Math.sin(t * 0.27 * Math.PI * 2 - 1.4) * 0.1 + Math.sin(t * 0.23) * 0.14
    float.current.rotation.z = Math.sin(t * 0.21) * 0.07
    float.current.rotation.x = Math.sin(t * 0.17) * 0.06
    float.current.rotation.y = t * 0.05
  })

  return (
    <group ref={group} {...props}>
      <group ref={float}>
        <mesh geometry={parts.arms} material={parts.armMaterial} frustumCulled={false} renderOrder={1} />
        <mesh geometry={parts.tentacles} material={parts.tentacleMaterial} frustumCulled={false} renderOrder={2} />
        <mesh geometry={parts.bell} material={parts.bellMaterial} frustumCulled={false} renderOrder={3} />
      </group>
    </group>
  )
}
