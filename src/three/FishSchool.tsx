import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, SphereGeometry, type Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { STATIONS } from '../lib/dive'
import { oceanMaterial, seeded } from './ocean'

function fishGeometry() {
  const body = new SphereGeometry(1, 10, 8).scale(0.5, 0.15, 0.06).toNonIndexed()
  body.deleteAttribute('uv')
  const tail = new BufferGeometry()
  const p = [-0.42, 0, 0, -0.78, 0.2, 0, -0.66, 0, 0, -0.42, 0, 0, -0.66, 0, 0, -0.78, -0.2, 0]
  const n = Array.from({ length: 6 }, () => [0, 0, 1]).flat()
  tail.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  tail.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3))
  return mergeGeometries([body, tail])!
}

/** A silver school turning as one body, lit from the surface. */
export function FishSchool({ count }: { count: number }) {
  const mesh = useRef<Mesh>(null)
  const [geometry, material] = useMemo(() => {
    const r = seeded(29)
    const fish = fishGeometry()
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', fish.getAttribute('position'))
    g.setAttribute('normal', fish.getAttribute('normal'))
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) seeds.set([r(), r() + r() - 1, r() + r() - 1, r()], i * 4)
    g.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4))
    g.instanceCount = count
    const m = oceanMaterial({
      blend: 'premultiplied',
      uniforms: { uPresence: { value: 1 } },
      side: DoubleSide,
      vertex: /* glsl */ `
        attribute vec4 aSeed; varying float vLight; varying float vD; varying float vFlash;
        vec3 path(float a) {
          return vec3(cos(a) * 6.2 + cos(a * 2.0) * 0.8, sin(a * 2.0 + 0.6) * 0.9 + sin(a) * 0.8, sin(a) * 3.4 - 3.5);
        }
        void main() {
          float a = aSeed.x * 2.6 + uTime * 0.11 + sin(uTime * 0.3 + aSeed.w * 6.0) * 0.03;
          vec3 c = path(a), f = normalize(path(a + 0.03) - c);
          vec3 side = normalize(cross(f, vec3(0.0, 1.0, 0.0))), up = cross(side, f);
          float spread = 0.45 + 0.75 * sin(aSeed.x * 3.14159);
          c += side * aSeed.y * 1.2 * spread + up * aSeed.z * 0.95 * spread;
          vec3 p = position * (0.20 + aSeed.w * 0.13);
          p.z += sin(position.x * 5.0 - uTime * (7.0 + aSeed.w * 3.0) + aSeed.w * 30.0) * 0.035 * (0.6 - position.x);
          vec3 w = c + f * p.x + up * p.y + side * p.z;
          vec3 n = normalize(f * normal.x + up * normal.y + side * normal.z);
          vLight = n.y * 0.5 + 0.5;
          vFlash = safePow(max(0.0, sin(a * 5.0 + aSeed.w * 1.2)), 10.0);
          vec4 mv = modelViewMatrix * vec4(w, 1.0);
          vD = -mv.z; gl_Position = projectionMatrix * mv;
        }`,
      fragment: /* glsl */ `
        uniform float uPresence; varying float vLight; varying float vD; varying float vFlash;
        void main() {
          vec3 col = mix(vec3(0.001, 0.012, 0.026), vec3(0.03, 0.30, 0.36), safePow(vLight, 2.5));
          col += FOAM * vFlash * vLight * 0.5;
          float a = visibility(vD) * uPresence;
          gl_FragColor = vec4(col * a, a * 0.95);
          #include <colorspace_fragment>
        }`,
    })
    return [g, m] as const
  }, [count])
  /* On tall screens the school swims behind the copy, so it stays a shadow. */
  const { width, height } = useThree((s) => s.viewport)
  useFrame(({ camera }) => {
    material.uniforms.uPresence.value = width < height ? 0.3 : 1
    if (mesh.current) mesh.current.visible = Math.abs(camera.position.y - STATIONS.about) < 13
  })
  return <mesh ref={mesh} geometry={geometry} material={material} position={[1.5, STATIONS.about + 0.4, 0]} frustumCulled={false} />
}
