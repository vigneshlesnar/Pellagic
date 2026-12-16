import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, DoubleSide, type Group } from 'three'
import { dive } from '../lib/dive'
import { oceanMaterial, seeded } from './ocean'

/** Full-screen water column: colour gradient, surface shimmer and volumetric rays. */
function WaterColumn() {
  const [geometry, material] = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    const m = oceanMaterial({
      blend: 'opaque',
      depthTest: false,
      uniforms: { uAspect: { value: 1 } },
      vertex: /* glsl */ `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
      fragment: /* glsl */ `
        varying vec2 vUv; uniform float uAspect;
        void main() {
          vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
          float sun = exp(-uDepth * 7.5);
          vec3 top = mix(vec3(0.0015, 0.009, 0.024), vec3(0.002, 0.050, 0.100), sun);
          vec3 bottom = mix(vec3(0.0005, 0.0022, 0.0065), vec3(0.0006, 0.006, 0.020), sun);
          float drift = fbm(p * 1.6 + vec2(uTime * 0.015, uDepth * 14.0)) - 0.5;
          vec3 col = mix(bottom, top, smoothstep(-0.1, 1.15, vUv.y + drift * 0.3));

          /* Light enters above the frame and fans downwards. */
          vec2 src = vec2(0.16 * uAspect, 1.32);
          vec2 d = p - src;
          float len = length(d);
          float a = atan(d.x, -d.y);
          float rays = noise(vec2(a * 9.0 + uTime * 0.05, uTime * 0.11)) * 0.6
                     + noise(vec2(a * 23.0 - uTime * 0.08, uTime * 0.17 + 4.0)) * 0.4;
          rays = smoothstep(0.42, 0.95, rays);
          float cone = exp(-a * a * 1.6);
          float fall = exp(-len * 1.35) * 2.1;
          float murk = 0.65 + 0.35 * fbm(p * 2.4 - vec2(0.0, uTime * 0.03));
          col += vec3(0.015, 0.30, 0.42) * rays * cone * fall * murk * sun;
          col += vec3(0.006, 0.19, 0.28) * exp(-len * 2.3) * 1.5 * sun;

          /* The underside of the surface. */
          float lid = smoothstep(0.72, 1.12, vUv.y) * exp(-uDepth * 22.0);
          vec2 s = vec2(p.x / max(0.12, 1.35 - vUv.y), 1.0 / max(0.12, 1.35 - vUv.y));
          col += vec3(0.06, 0.48, 0.58) * caustic(s * 1.1, uTime * 1.2) * lid * 0.55;

          col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 500.0;
          gl_FragColor = vec4(max(col, 0.0), 1.0);
          #include <colorspace_fragment>
        }`,
    })
    return [g, m] as const
  }, [])
  useFrame(({ size }) => {
    material.uniforms.uAspect.value = size.width / size.height
  })
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={-100} />
}

/** A few physical shafts that the camera actually moves past. */
function LightShafts({ count }: { count: number }) {
  const group = useRef<Group>(null)
  const shafts = useMemo(() => {
    const r = seeded(11)
    return Array.from({ length: count }, (_, i) => ({
      x: -8 + (i / Math.max(1, count - 1)) * 17 + r() * 1.5,
      z: -9 + r() * 9,
      width: 0.8 + r() * 1.9,
      tilt: 0.14 + r() * 0.16,
      seed: r() * 10,
    }))
  }, [count])
  const materials = useMemo(
    () =>
      shafts.map(({ seed }) =>
        oceanMaterial({
          side: DoubleSide,
          uniforms: { uSeed: { value: seed } },
          vertex: /* glsl */ `varying vec2 vUv; varying float vD; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
          fragment: /* glsl */ `
            varying vec2 vUv; varying float vD; uniform float uSeed;
            void main() {
              float edge = safePow(sin(vUv.x * 3.14159), 2.0);
              float strands = 0.45 + 0.55 * noise(vec2(vUv.x * 7.0 + uSeed, uTime * 0.16 + uSeed));
              float breathe = 0.6 + 0.4 * sin(uTime * 0.35 + uSeed * 3.0);
              float a = edge * strands * breathe * safePow(vUv.y, 1.7) * smoothstep(1.0, 0.86, vUv.y);
              a *= smoothstep(1.5, 5.0, vD) * 0.16;
              gl_FragColor = vec4(mix(CYAN, GLOW, 0.3) * 0.7, a * exp(-uDepth * 5.0));
              #include <colorspace_fragment>
            }`,
        }),
      ),
    [shafts],
  )
  useFrame(({ camera }) => {
    if (group.current) group.current.visible = camera.position.y > -24
  })
  return (
    <group ref={group}>
      {shafts.map((s, i) => (
        <mesh key={i} position={[s.x, -5, s.z]} rotation={[0, 0, -s.tilt]} material={materials[i]} renderOrder={-50}>
          <planeGeometry args={[s.width, 28]} />
        </mesh>
      ))}
    </group>
  )
}

/** Key, rim and travelling lamp light for the few standard (non-shader) materials. */
export function OceanLighting({ shafts }: { shafts: number }) {
  const lamp = useRef<Group>(null)
  useFrame(({ camera }) => {
    lamp.current?.position.set(camera.position.x + dive.pointerX * 4, camera.position.y + dive.pointerY * 2.5 + 1, 5)
  })
  return (
    <>
      <WaterColumn />
      <LightShafts count={shafts} />
      <ambientLight intensity={0.15} color="#063B55" />
      <directionalLight position={[2, 10, 3]} intensity={0.9} color="#72E8E3" />
      <group ref={lamp}>
        <pointLight intensity={26} distance={16} color="#9ff3ee" />
      </group>
      <Environment frames={1} resolution={64}>
        <Lightformer form="rect" intensity={2.4} color="#72E8E3" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#00C8D9" position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[4, 1, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#E9F5F5" position={[5, 0, 3]} rotation-y={-Math.PI / 2} scale={[1, 5, 1]} />
      </Environment>
    </>
  )
}
