import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  ExtrudeGeometry,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Shape,
  Vector3,
  type Group,
  type InstancedMesh,
  type IUniform,
} from 'three'
import { ocean, oceanMaterial, seeded } from './ocean'

/** `active` eases from 0 to 1 while a service is hovered, focused or opened. */
export type VisualProps = { active: IUniform<number>; detail: number }

const ACTIVE = /* glsl */ `uniform float uActive;`
const POINT_SCALE = /* glsl */ `uViewHeight * uPixelRatio * 1.3 / -mv.z`

/* 1. Brand Development: a coral that grows light from its root to its tips. */
export function Coral({ active, detail }: VisualProps) {
  const [geometry, material] = useMemo(() => {
    const r = seeded(41)
    const pos: number[] = []
    const nor: number[] = []
    const reach: number[] = []
    const index: number[] = []
    const radial = detail > 0.5 ? 7 : 5

    const tube = (points: Vector3[], r0: number, r1: number, t0: number, t1: number) => {
      const base = pos.length / 3
      points.forEach((p, i) => {
        const k = i / (points.length - 1)
        const dir = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize()
        const u = new Vector3(0.31, 0.17, 0.93).cross(dir).normalize()
        const w = dir.clone().cross(u)
        const radius = MathUtils.lerp(r0, r1, k)
        for (let j = 0; j < radial; j++) {
          const a = (j / radial) * Math.PI * 2
          const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a))
          pos.push(p.x + n.x * radius, p.y + n.y * radius, p.z + n.z * radius)
          nor.push(n.x, n.y, n.z)
          reach.push(MathUtils.lerp(t0, t1, k))
          if (i < points.length - 1) {
            const a0 = base + i * radial + j
            const b0 = base + i * radial + ((j + 1) % radial)
            index.push(a0, b0, a0 + radial, b0, b0 + radial, a0 + radial)
          }
        }
      })
    }

    const MAX = 6
    const grow = (from: Vector3, dir: Vector3, length: number, radius: number, level: number) => {
      const points = [from.clone()]
      const d = dir.clone()
      for (let i = 0; i < 4; i++) {
        d.add(new Vector3((r() - 0.5) * 0.35, 0.1, (r() - 0.5) * 0.35)).normalize()
        points.push(points[i].clone().addScaledVector(d, length / 4))
      }
      tube(points, radius, radius * 0.72, level / MAX, (level + 1) / MAX)
      if (level >= MAX - 1) return
      const forks = level < 2 ? 3 : 2
      for (let i = 0; i < forks; i++) {
        const spin = (i / forks) * Math.PI * 2 + r() * 1.8
        const fork = new Vector3(Math.cos(spin), 0.15, Math.sin(spin) * 0.8).multiplyScalar(0.62 + r() * 0.3)
        grow(points[points.length - 1], d.clone().add(fork).normalize(), length * (0.74 + r() * 0.14), radius * 0.7, level + 1)
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4
      const root = new Vector3(Math.cos(a) * 0.12, -1.75, Math.sin(a) * 0.12)
      grow(root, new Vector3(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.5).normalize(), 0.82, 0.1, 0)
    }

    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
    g.setAttribute('aReach', new BufferAttribute(new Float32Array(reach), 1))
    g.setIndex(index)
    const m = oceanMaterial({
      blend: 'opaque',
      uniforms: { uActive: active },
      vertex: /* glsl */ `
        attribute float aReach; varying float vReach; varying vec3 vN; varying vec3 vView; varying vec3 vP;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.7 + p.y * 1.4) * 0.07 * aReach;
          p.z += cos(uTime * 0.55 + p.x * 1.3) * 0.06 * aReach;
          vReach = aReach; vP = position; vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vView = mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragment: /* glsl */ `
        ${ACTIVE} varying float vReach; varying vec3 vN; varying vec3 vView; varying vec3 vP;
        void main() {
          float rim = safePow(1.0 - abs(dot(normalize(vN), normalize(-vView))), 2.0);
          float polyps = smoothstep(0.66, 0.9, noise3(vP * 26.0));
          float wave = safePow(0.5 + 0.5 * sin(vReach * 7.0 - uTime * 1.3), 5.0);
          vec3 col = mix(vec3(0.002, 0.016, 0.034), vec3(0.004, 0.07, 0.11), vReach);
          col += vec3(0.01, 0.10, 0.14) * max(vN.y, 0.0);
          col += CYAN * rim * (0.22 + vReach * 0.5);
          col += GLOW * polyps * (0.12 + vReach * 0.55) * (0.6 + uActive);
          col += GLOW * wave * smoothstep(0.1, 1.0, vReach) * (0.28 + uActive * 0.9);
          col += FOAM * smoothstep(0.9, 1.0, vReach) * (0.55 + uActive * 0.8);
          gl_FragColor = vec4(mix(uFog * 0.4, col, visibility(length(vView))), 1.0);
          #include <colorspace_fragment>
        }`,
    })
    return [g, m] as const
  }, [active, detail])
  return <mesh geometry={geometry} material={material} />
}

/* 2. Digital Marketing: thousands of sparks pulled into one current. */
export function Current({ active, detail }: VisualProps) {
  const [geometry, material] = useMemo(() => {
    const count = Math.round(11000 * detail)
    const r = seeded(53)
    const seed = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) seed.set([r(), r(), r(), r()], i * 4)
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new BufferAttribute(seed, 4))
    const m = oceanMaterial({
      uniforms: { uActive: active },
      vertex: /* glsl */ `
        attribute vec4 aSeed; ${ACTIVE} varying float vA; varying vec3 vC;
        void main() {
          float t = fract(aSeed.x + uTime * (0.028 + aSeed.w * 0.02));
          float arm = floor(aSeed.y * 3.0) / 3.0 * 6.28318;
          float pull = safePow(1.0 - t, 1.35);
          float radius = pull * 2.35 + 0.10;
          float a = arm + t * 7.0 + uTime * 0.12;
          float thick = (0.05 + 0.26 * pull * aSeed.w) * (1.0 - uActive * 0.45);
          vec3 p = vec3(cos(a) * radius, (0.5 - t) * 0.5 + sin(a * 2.0 + arm) * 0.22 * pull, sin(a) * radius);
          vec3 j = vec3(aSeed.z, fract(aSeed.z * 17.3), fract(aSeed.z * 41.7)) - 0.5;
          p += j * thick * 2.0;
          float lift = smoothstep(0.86, 1.0, t);
          p.y += lift * lift * 2.6;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float core = smoothstep(0.45, 1.0, t);
          vC = mix(CYAN * 0.8, FOAM, core * 0.75 + step(0.97, aSeed.w) * 0.25);
          vA = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.93, t) * (0.75 + core * 0.25 + uActive * 0.25) * visibility(-mv.z);
          gl_PointSize = (0.017 + aSeed.w * aSeed.w * 0.034) * ${POINT_SCALE};
          gl_Position = projectionMatrix * mv;
        }`,
      fragment: /* glsl */ `
        varying float vA; varying vec3 vC;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vC, exp(-r * r * 4.0) * step(r, 1.0) * vA);
          #include <colorspace_fragment>
        }`,
    })
    return [g, m] as const
  }, [active, detail])
  return (
    <group rotation={[0.85, 0, -0.26]}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  )
}

/* 3. Creative Designing: a shell built from precise plates that fan open. */
export function Sculpture({ active, detail }: VisualProps) {
  const mesh = useRef<InstancedMesh>(null)
  const count = detail > 0.5 ? 64 : 40
  const material = useMemo(
    () =>
      oceanMaterial({
        blend: 'opaque',
        uniforms: { uActive: active, uCount: { value: count } },
        vertex: /* glsl */ `
          uniform float uCount; varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying float vK;
          void main() {
            vUv = uv; vK = float(gl_InstanceID) / (uCount - 1.0);
            mat3 turn = mat3(instanceMatrix);
            turn = mat3(normalize(turn[0]), normalize(turn[1]), normalize(turn[2]));
            vN = normalize(normalMatrix * turn * normal);
            vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vView = mv.xyz;
            gl_Position = projectionMatrix * mv;
          }`,
        fragment: /* glsl */ `
          ${ACTIVE} varying vec2 vUv; varying vec3 vN; varying vec3 vView; varying float vK;
          void main() {
            vec3 n = normalize(vN), v = normalize(-vView);
            float rim = safePow(1.0 - abs(dot(n, v)), 2.0);
            float sheen = safePow(max(dot(reflect(-v, n), normalize(vec3(0.35, 0.8, 0.45))), 0.0), 5.0);
            float band = 0.5 + 0.5 * sin(vK * 9.0 - uTime * 0.7);
            vec3 col = mix(vec3(0.001, 0.016, 0.05), vec3(0.0, 0.13, 0.20), vK);
            col += mix(CYAN, vec3(0.02, 0.16, 0.62), band) * rim * 0.75;
            col += mix(GLOW, FOAM, 0.5) * sheen * 0.75;
            vec2 edge = min(vUv, 1.0 - vUv);
            col += GLOW * smoothstep(0.018, 0.0, min(edge.x, edge.y)) * (0.22 + safePow(band, 4.0) * (0.7 + uActive));
            gl_FragColor = vec4(mix(uFog * 0.4, col, visibility(length(vView))), 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [active, count],
  )
  const scratch = useMemo(() => ({ m: new Matrix4(), r: new Matrix4(), t: new Matrix4(), s: new Matrix4() }), [])
  useFrame(() => {
    if (!mesh.current) return
    const { m, r, t, s } = scratch
    const time = ocean.uTime.value
    const open = active.value
    for (let i = 0; i < count; i++) {
      const k = i / (count - 1)
      const swell = Math.sin(k * Math.PI)
      const size = 0.22 + swell * (1.2 + open * 0.28) * (0.86 + 0.14 * Math.sin(k * 9 + time * 0.5))
      m.makeRotationY(k * Math.PI * (1.15 + open * 0.75) + time * 0.16)
      r.makeRotationZ(Math.sin(k * Math.PI * 2 + time * 0.3) * 0.16)
      t.makeTranslation(0, (k - 0.5) * (3.3 + open * 0.35), 0)
      s.makeScale(size * 1.5, 1, size * 0.62)
      mesh.current.setMatrixAt(i, t.multiply(r).multiply(m).multiply(s))
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group rotation={[0.18, 0, 0.42]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} material={material} frustumCulled={false}>
        <boxGeometry args={[1, 0.026, 1]} />
      </instancedMesh>
    </group>
  )
}

/* 4. Video Production: a drifting lens whose aperture opens onto light. */
const BLADES = 9
const BARREL: [radius: number, tube: number, z: number][] = [
  [1.42, 0.16, 0],
  [1.5, 0.07, 0.34],
  [1.3, 0.05, 0.52],
  [1.62, 0.045, -0.3],
]

export function Lens({ active }: VisualProps) {
  const root = useRef<Group>(null)
  const blades = useRef<Group>(null)
  const parts = useMemo(() => {
    /* Each blade pivots on the barrel and reaches past the centre when closed. */
    const shape = new Shape()
    shape.moveTo(0.12, -0.1)
    shape.quadraticCurveTo(-0.7, -0.5, -1.45, 0.1)
    shape.quadraticCurveTo(-1.1, 0.75, -0.35, 0.95)
    shape.quadraticCurveTo(0.12, 0.7, 0.12, -0.1)
    const face = /* glsl */ `varying vec3 vN; varying vec3 vView; varying vec2 vUv;
      void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = mv.xyz; gl_Position = projectionMatrix * mv; }`
    return {
      blade: new ExtrudeGeometry(shape, { depth: 0.01, bevelEnabled: false, curveSegments: 16 }),
      metal: new MeshStandardMaterial({ color: '#0d3b4c', metalness: 0.95, roughness: 0.28, side: DoubleSide }),
      dark: new MeshStandardMaterial({ color: '#082b3c', metalness: 0.85, roughness: 0.4, side: DoubleSide }),
      glass: oceanMaterial({
        vertex: face,
        fragment: /* glsl */ `
          varying vec3 vN; varying vec3 vView; varying vec2 vUv;
          void main() {
            vec3 n = normalize(vN); float f = safePow(1.0 - abs(dot(n, normalize(-vView))), 2.2);
            vec3 coat = mix(vec3(0.0, 0.35, 0.5), vec3(0.30, 0.75, 0.65), 0.5 + 0.5 * sin(f * 9.0 + n.x * 3.0));
            float glint = smoothstep(0.965, 0.975, dot(n, normalize(vec3(-0.45, 0.6, 0.66)))) * smoothstep(0.995, 0.972, dot(n, normalize(vec3(-0.38, 0.5, 0.75))));
            gl_FragColor = vec4(coat * f * 0.8 + FOAM * glint * 0.5, visibility(length(vView)));
            #include <colorspace_fragment>
          }`,
      }),
      light: oceanMaterial({
        uniforms: { uActive: active },
        vertex: face,
        fragment: /* glsl */ `
          ${ACTIVE} varying vec3 vN; varying vec3 vView; varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
            float core = exp(-r * r * 7.0);
            float streak = safePow(abs(cos(a * 4.5 + uTime * 0.12)), 30.0) * exp(-r * 2.6);
            float flicker = 0.9 + 0.1 * noise(vec2(uTime * 6.0, 1.0));
            vec3 col = mix(GLOW, FOAM, core) * (core * 1.5 + streak * 0.5 + exp(-r * 2.8) * 0.5);
            gl_FragColor = vec4(col * flicker * (0.75 + uActive * 0.7), smoothstep(1.0, 0.6, r) * visibility(length(vView)));
            #include <colorspace_fragment>
          }`,
      }),
    }
  }, [active])
  useFrame(() => {
    const time = ocean.uTime.value
    const open = 0.5 + Math.sin(time * 0.5) * 0.1 + active.value * 0.42
    blades.current?.children.forEach((b) => {
      b.children[0].rotation.z = -open
    })
    root.current?.rotation.set(0.12 + Math.sin(time * 0.23) * 0.08, -0.42 + Math.sin(time * 0.3) * 0.14, 0)
  })
  return (
    <group ref={root}>
      <mesh position-z={-0.5} material={parts.light}>
        <planeGeometry args={[4.6, 4.6]} />
      </mesh>
      <group ref={blades} scale={0.82}>
        {Array.from({ length: BLADES }, (_, i) => (
          <group key={i} rotation-z={(i / BLADES) * Math.PI * 2}>
            <mesh geometry={parts.blade} material={parts.dark} position={[1.36, 0, i * 0.012]} rotation-x={0.03} />
          </group>
        ))}
      </group>
      {BARREL.map(([radius, tube, z]) => (
        <mesh key={z} position-z={z} material={parts.metal}>
          <torusGeometry args={[radius, tube, 20, 96]} />
        </mesh>
      ))}
      <mesh material={parts.metal} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[1.56, 1.66, 0.75, 72, 1, true]} />
      </mesh>
      <mesh material={parts.glass} position-z={-0.35} rotation-x={Math.PI / 2}>
        <sphereGeometry args={[1.62, 56, 20, 0, Math.PI * 2, 0, 0.95]} />
      </mesh>
    </group>
  )
}

/* 5. Social Media Management: a living network passing signals between nodes. */
export function Network({ active, detail }: VisualProps) {
  const spin = useRef<Group>(null)
  const parts = useMemo(() => {
    const n = detail > 0.5 ? 84 : 48
    const r = seeded(67)
    const nodes = Array.from({ length: n }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / n
      const a = i * 2.39996
      const rad = Math.sqrt(1 - y * y)
      const shell = 1.25 + r() * 0.6
      return new Vector3(Math.cos(a) * rad * shell, y * shell, Math.sin(a) * rad * shell)
    })
    const linePos: number[] = []
    const lineT: number[] = []
    const seen = new Set<string>()
    nodes.forEach((p, i) => {
      const nearest = nodes
        .map((q, j) => [p.distanceTo(q), j] as const)
        .sort((a, b) => a[0] - b[0])
        .slice(1, 4)
      for (const [, j] of nearest) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`
        if (seen.has(key)) continue
        seen.add(key)
        const s = r()
        linePos.push(p.x, p.y, p.z, nodes[j].x, nodes[j].y, nodes[j].z)
        lineT.push(0, s, 1, s)
      }
    })
    const points = new BufferGeometry().setFromPoints(nodes)
    points.setAttribute('aSeed', new BufferAttribute(new Float32Array(nodes.map(() => r())), 1))
    const lines = new BufferGeometry()
    lines.setAttribute('position', new BufferAttribute(new Float32Array(linePos), 3))
    lines.setAttribute('aT', new BufferAttribute(new Float32Array(lineT), 2))
    const breathe = /* glsl */ `vec3 p = position * (1.0 + 0.05 * sin(uTime * 0.8 + position.y * 2.0) + uActive * 0.08);`
    return {
      points,
      lines,
      pointMaterial: oceanMaterial({
        uniforms: { uActive: active },
        vertex: /* glsl */ `
          attribute float aSeed; ${ACTIVE} varying float vA; varying float vS;
          void main() { ${breathe}
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float ping = safePow(0.5 + 0.5 * sin(uTime * 1.1 + aSeed * 40.0), 8.0);
            vS = aSeed; vA = (0.55 + ping * 0.7 + uActive * 0.4) * visibility(-mv.z);
            gl_PointSize = (0.13 + step(0.8, aSeed) * 0.17 + ping * 0.06) * ${POINT_SCALE};
            gl_Position = projectionMatrix * mv;
          }`,
        fragment: /* glsl */ `
          varying float vA; varying float vS;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
            float core = smoothstep(0.26, 0.18, r), ring = smoothstep(0.07, 0.0, abs(r - 0.58)) * step(0.8, vS);
            gl_FragColor = vec4(mix(GLOW, FOAM, core), (core + ring * 0.6 + exp(-r * 4.0) * 0.4) * vA);
            #include <colorspace_fragment>
          }`,
      }),
      lineMaterial: oceanMaterial({
        uniforms: { uActive: active },
        vertex: /* glsl */ `
          attribute vec2 aT; ${ACTIVE} varying vec2 vT; varying float vD;
          void main() { ${breathe} vT = aT; vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragment: /* glsl */ `
          ${ACTIVE} varying vec2 vT; varying float vD;
          void main() {
            float head = fract(uTime * (0.16 + vT.y * 0.22) + vT.y * 9.0);
            float signal = smoothstep(0.16, 0.0, abs(vT.x - head));
            gl_FragColor = vec4(mix(CYAN, FOAM, signal), (0.22 + signal * (0.9 + uActive)) * visibility(vD));
            #include <colorspace_fragment>
          }`,
      }),
    }
  }, [active, detail])
  useFrame(() => {
    spin.current?.rotation.set(0.25, ocean.uTime.value * 0.09, 0.1)
  })
  return (
    <group ref={spin}>
      <lineSegments geometry={parts.lines} material={parts.lineMaterial} />
      <points geometry={parts.points} material={parts.pointMaterial} />
    </group>
  )
}

/* 6. SEO: sonar mapping a sea floor nobody has charted yet. */
export function Sonar({ active, detail }: VisualProps) {
  const [terrain, terrainMaterial, dialMaterial] = useMemo(() => {
    const rings = Math.round(62 * Math.sqrt(detail))
    const pos: number[] = []
    for (let i = 2; i < rings; i++) {
      const radius = (i / rings) * 2.35
      const n = Math.round(i * 4.6)
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + i * 0.13
        pos.push(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    const sweep = /* glsl */ `float sweep(vec2 p, float speed) { float a = atan(p.y, p.x) / 6.28318; return safePow(fract(a - uTime * speed), 5.0); }`
    const t = oceanMaterial({
      uniforms: { uActive: active },
      vertex: /* glsl */ `
        ${ACTIVE} ${sweep} varying float vA; varying float vH;
        void main() {
          vec3 p = position;
          float h = safePow(fbm(p.xz * 1.25 + 4.0), 1.6) * 1.9 - 0.3;
          p.y = h * smoothstep(2.35, 1.5, length(p.xz)); vH = clamp(h, 0.0, 1.0);
          float s = sweep(p.xz, -0.11);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vA = (0.20 + s * 1.5 + vH * 0.35 + uActive * 0.25) * visibility(-mv.z);
          gl_PointSize = (0.017 + s * 0.022) * ${POINT_SCALE};
          gl_Position = projectionMatrix * mv;
        }`,
      fragment: /* glsl */ `
        varying float vA; varying float vH;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(mix(CYAN, FOAM, vH * vH), smoothstep(1.0, 0.4, r) * vA);
          #include <colorspace_fragment>
        }`,
    })
    const d = oceanMaterial({
      side: DoubleSide,
      uniforms: { uActive: active },
      vertex: /* glsl */ `varying vec2 vP; varying float vD; void main() { vP = vec2(position.x, -position.y); vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragment: /* glsl */ `
        ${ACTIVE} ${sweep} varying vec2 vP; varying float vD;
        void main() {
          float r = length(vP);
          float w = fwidth(r);
          float ring = smoothstep(w * 1.5, 0.0, abs(fract(r * 2.0) - 0.5) / 2.0);
          float a = atan(vP.y, vP.x);
          float tick = smoothstep(0.93, 1.0, cos(a * 72.0)) * smoothstep(2.34, 2.36, r) * smoothstep(2.48, 2.46, r);
          float s = sweep(vP, -0.11);
          float beat = fract(uTime * 0.22);
          float echo = smoothstep(0.09, 0.0, abs(r - beat * 2.5)) * (1.0 - beat);
          float alpha = ring * 0.20 + tick * 0.7 + s * 0.24 * step(r, 2.4) + echo * (0.3 + uActive * 0.6);
          gl_FragColor = vec4(mix(CYAN, GLOW, s), alpha * visibility(vD));
          #include <colorspace_fragment>
        }`,
    })
    return [g, t, d] as const
  }, [active, detail])
  return (
    <group rotation={[0.62, 0.35, 0]}>
      <points geometry={terrain} material={terrainMaterial} frustumCulled={false} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.35} material={dialMaterial}>
        <circleGeometry args={[2.5, 96]} />
      </mesh>
    </group>
  )
}

export const serviceVisuals = [Coral, Current, Sculpture, Lens, Network, Sonar]
