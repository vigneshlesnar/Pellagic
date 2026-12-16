import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Group } from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { STATIONS } from '../lib/dive'
import { ocean, oceanMaterial, seeded } from './ocean'

const TOP = STATIONS.work + 9
const BOTTOM = STATIONS.contact - 3.4
const PORTAL = { y: STATIONS.contact + 0.1, z: -7 }

/** `flare` opens the canyon out at its mouth, so the walls drift in from the edge of sight. */
function rockGeometry(width: number, height: number, sx: number, sy: number, seed: number, relief: number, flare = 0) {
  const g = new PlaneGeometry(width, height, sx, sy)
  const noise = new SimplexNoise({ random: seeded(seed) })
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    let h = 0
    let amp = 1
    let f = 0.13
    for (let o = 0; o < 5; o++) {
      h += (1 - Math.abs(noise.noise(p.getX(i) * f, p.getY(i) * f * 0.62))) * amp
      amp *= 0.5
      f *= 2.1
    }
    const mouth = Math.max(0, p.getY(i) / (height / 2) - 0.35)
    p.setZ(i, (h - 1.1) * relief - mouth * mouth * flare)
  }
  g.computeVertexNormals()
  return g
}

function useRockMaterial() {
  return useMemo(
    () =>
      oceanMaterial({
        blend: 'opaque',
        side: DoubleSide,
        uniforms: { uPortalY: { value: PORTAL.y }, uPortalZ: { value: PORTAL.z } },
        vertex: /* glsl */ `
          varying vec3 vW; varying vec3 vN; varying float vD;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
            vN = normalize(mat3(modelMatrix) * normal);
            vec4 mv = viewMatrix * w; vD = length(mv.xyz); gl_Position = projectionMatrix * mv;
          }`,
        fragment: /* glsl */ `
          uniform float uPortalY; uniform float uPortalZ; varying vec3 vW; varying vec3 vN; varying float vD;
          void main() {
            vec3 n = normalize(vN); if (dot(n, cameraPosition - vW) < 0.0) n = -n;
            float grain = noise3(vW * 2.6) * 0.6 + noise3(vW * 9.0) * 0.4;
            vec3 col = vec3(0.0015, 0.010, 0.020) * (0.5 + grain);
            col += vec3(0.002, 0.030, 0.048) * max(n.y, 0.0) * grain * 1.6;

            vec3 l = uLamp - vW; float ld = length(l);
            col += vec3(0.010, 0.11, 0.14) * max(dot(n, l / ld), 0.0) * exp(-ld * 0.22) * (0.5 + grain);

            vec3 g = vec3(0.0, uPortalY, uPortalZ) - vW; float gd = length(g);
            col += vec3(0.02, 0.50, 0.56) * max(dot(n, g / gd) * 0.8 + 0.2, 0.0) * exp(-gd * 0.26) * (0.35 + grain);

            /* Colonies of bioluminescence. */
            float colony = smoothstep(0.52, 0.78, noise3(vW * 0.42 + 9.0));
            if (colony > 0.0) {
              float speck = smoothstep(0.80, 0.93, noise3(vW * 8.0)) * colony;
              float blink = 0.55 + 0.45 * sin(uTime * 0.9 + noise3(vW * 0.8) * 20.0);
              col += mix(CYAN, GLOW, grain) * speck * blink * 0.9;
            }

            gl_FragColor = vec4(mix(uFog, col, visibility(vD)), 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
}

/** A ring of light on the sea floor: where the dive, and the page, ends. */
function Portal() {
  const material = useMemo(
    () =>
      oceanMaterial({
        vertex: /* glsl */ `varying vec2 vUv; varying float vD; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragment: /* glsl */ `
          varying vec2 vUv; varying float vD;
          void main() {
            vec2 p = (vUv - 0.5) * 14.0; float r = length(p);
            vec2 dir = p / max(r, 0.001);
            /* A torn, breathing edge rather than a perfect circle. */
            float rr = r + (fbm(dir * 1.7 + uTime * 0.12) - 0.5) * 0.95 + (noise(dir * 6.0 - uTime * 0.2) - 0.5) * 0.14;
            float inside = smoothstep(2.75, 2.1, rr);
            /* Beyond it: sunlit water, seen from below. */
            float surface = caustic(p * 0.62 + vec2(0.0, uTime * 0.05), uTime * 1.1) * 0.5 + caustic(p * 1.3 + 5.0, uTime * 0.9) * 0.25;
            float lift = exp(-r * r * 0.28);
            vec3 col = mix(CYAN * 0.35, GLOW, lift) * inside * (0.30 + surface * 0.9);
            col += FOAM * lift * lift * inside * 0.42;
            col += GLOW * exp(-abs(rr - 2.6) * 5.5) * 0.42;
            col += CYAN * exp(-max(rr - 2.4, 0.0) * 0.95) * 0.20;
            float ray = smoothstep(0.45, 0.9, noise(dir * 4.0 + uTime * 0.07)) * smoothstep(2.2, 3.2, r) * exp(-max(r - 2.6, 0.0) * 0.6);
            col += CYAN * ray * 0.24;
            gl_FragColor = vec4(col, smoothstep(7.0, 4.5, r) * mix(1.0, visibility(vD), 0.6));
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  return (
    <mesh material={material} position={[0, PORTAL.y, PORTAL.z]}>
      <planeGeometry args={[14, 14]} />
    </mesh>
  )
}

/** The research vessel that accompanies the Expeditions section. */
function Submersible() {
  const sub = useRef<Group>(null)
  const prop = useRef<Group>(null)
  const narrow = useThree((s) => s.viewport.width) < 6
  const mat = useMemo(
    () => ({
      hull: new MeshStandardMaterial({ color: '#c9d9da', metalness: 0.35, roughness: 0.42 }),
      frame: new MeshStandardMaterial({ color: '#0b2c3c', metalness: 0.8, roughness: 0.4 }),
      acrylic: new MeshStandardMaterial({
        color: '#0a6f84',
        metalness: 0.2,
        roughness: 0.06,
        transparent: true,
        opacity: 0.5,
        emissive: '#0f8fa0',
        emissiveIntensity: 0.35,
      }),
      lamp: new MeshBasicMaterial({ color: '#dffdfb', blending: AdditiveBlending }),
      beam: oceanMaterial({
        side: DoubleSide,
        vertex: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragment: /* glsl */ `
          varying vec2 vUv; varying vec3 vN; varying vec3 vV;
          void main() {
            float soft = safePow(abs(dot(normalize(vN), vV)), 1.8);
            float dust = 0.7 + 0.6 * noise(vec2(vUv.x * 22.0, vUv.y * 9.0 + uTime * 0.25));
            gl_FragColor = vec4(mix(GLOW, FOAM, 0.4), soft * safePow(vUv.y, 2.0) * dust * 0.26);
            #include <colorspace_fragment>
          }`,
      }),
    }),
    [],
  )
  useFrame(({ camera }) => {
    if (!sub.current || !prop.current) return
    const s = STATIONS.work - camera.position.y
    const t = ocean.uTime.value
    sub.current.position.set((narrow ? 0.2 : 2.6) - s * 0.28, STATIONS.work + 1.5 - s * 0.55 + Math.sin(t * 0.5) * 0.12, -3.2)
    sub.current.rotation.set(Math.sin(t * 0.4) * 0.03, 0.5 + s * 0.05, Math.sin(t * 0.33) * 0.04 - 0.05)
    prop.current.rotation.x = t * 5
  })
  return (
    <group ref={sub} scale={narrow ? 0.6 : 0.95}>
      {/* Cabin */}
      <mesh material={mat.acrylic} position={[-0.95, 0, 0]}>
        <sphereGeometry args={[0.62, 40, 28]} />
      </mesh>
      <mesh material={mat.frame} position={[-0.95, 0, 0]} rotation-y={Math.PI / 2}>
        <torusGeometry args={[0.63, 0.035, 12, 56]} />
      </mesh>
      <mesh material={mat.frame} position={[-0.8, -0.2, 0]}>
        <sphereGeometry args={[0.26, 20, 14]} />
      </mesh>
      {/* Hull, sail and fins */}
      <mesh material={mat.hull} position={[0.15, 0.1, 0]} rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.5, 1.35, 12, 36]} />
      </mesh>
      <mesh material={mat.hull} position={[0.1, 0.66, 0]}>
        <boxGeometry args={[0.8, 0.28, 0.34]} />
      </mesh>
      <mesh material={mat.hull} position={[1.3, 0.42, 0]} rotation-z={-0.35}>
        <boxGeometry args={[0.46, 0.6, 0.05]} />
      </mesh>
      <mesh material={mat.hull} position={[1.25, 0.1, 0]}>
        <boxGeometry args={[0.4, 0.05, 1.3]} />
      </mesh>
      {/* Skids, struts and lamps */}
      {[-0.42, 0.42].map((z) => (
        <group key={z} position-z={z}>
          <mesh material={mat.frame} position={[0, -0.68, 0]} rotation-z={Math.PI / 2}>
            <capsuleGeometry args={[0.07, 1.9, 6, 16]} />
          </mesh>
          {[-0.5, 0.6].map((x) => (
            <mesh key={x} material={mat.frame} position={[x, -0.5, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
            </mesh>
          ))}
          <mesh material={mat.lamp} position={[-1.15, -0.52, 0]}>
            <sphereGeometry args={[0.075, 14, 10]} />
          </mesh>
          <mesh material={mat.beam} position={[-3.43, -1.26, z * 0.8]} rotation-z={-Math.PI / 2 + 0.31}>
            <cylinderGeometry args={[0.06, 1.05, 4.8, 40, 1, true]} />
          </mesh>
        </group>
      ))}
      {/* Thruster */}
      <mesh material={mat.frame} position={[1.62, 0.1, 0]} rotation-y={Math.PI / 2}>
        <torusGeometry args={[0.25, 0.045, 12, 36]} />
      </mesh>
      <group ref={prop} position={[1.62, 0.1, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} material={mat.hull} rotation-x={(i / 3) * Math.PI * 2}>
            <boxGeometry args={[0.03, 0.42, 0.07]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function Trench({ detail }: { detail: number }) {
  const root = useRef<Group>(null)
  const floor = useRef<Group>(null)
  const width = useThree((s) => s.viewport.width)
  const rock = useRockMaterial()
  const height = TOP - BOTTOM + 8
  const [left, right, ground] = useMemo(() => {
    const k = Math.sqrt(detail)
    return [
      rockGeometry(34, height, Math.round(90 * k), Math.round(130 * k), 5, 2.5, 42),
      rockGeometry(34, height, Math.round(90 * k), Math.round(130 * k), 8, 2.5, 42),
      rockGeometry(46, 34, Math.round(110 * k), Math.round(80 * k), 12, 1.0),
    ]
  }, [detail, height])
  /* Keep the walls at the edge of frame whatever the screen shape. */
  const wall = Math.min(8.6, Math.max(3.9, width * 0.62 + 1))
  useFrame(({ camera }) => {
    if (root.current) root.current.visible = camera.position.y < TOP + 12
    if (floor.current) floor.current.visible = camera.position.y < STATIONS.packages + 4
  })
  return (
    <group ref={root}>
      <mesh geometry={left} material={rock} position={[-wall, (TOP + BOTTOM) / 2, -10]} rotation-y={Math.PI / 2.35} />
      <mesh geometry={right} material={rock} position={[wall, (TOP + BOTTOM) / 2, -10]} rotation-y={-Math.PI / 2.35} />
      <Submersible />
      <group ref={floor}>
        <mesh geometry={ground} material={rock} position={[0, BOTTOM, -6]} rotation-x={-Math.PI / 2} />
        <Portal />
      </group>
    </group>
  )
}
