import { useMemo } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { oceanMaterial, seeded } from './ocean'

const BOX = [22, 15, 17] as const

/**
 * Marine snow. One box of points is wrapped around the camera forever, so a
 * single draw call fills the whole water column. Depth of field is painted per
 * particle: size and softness grow with distance from the focal plane, which
 * looks like a lens without paying for a post-processing pass.
 */
export function Particles({ count }: { count: number }) {
  const [geometry, material] = useMemo(() => {
    const r = seeded(3)
    const position = new Float32Array(count * 3)
    const seed = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      position.set([r() * BOX[0], r() * BOX[1], r() * BOX[2]], i * 3)
      seed.set([r(), r()], i * 2)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3))
    g.setAttribute('aSeed', new BufferAttribute(seed, 2))
    const m = oceanMaterial({
      vertex: /* glsl */ `
        attribute vec2 aSeed; varying float vAlpha; varying float vSoft; varying vec3 vColor;
        void main() {
          vec3 box = vec3(${BOX.map((n) => n.toFixed(1)).join(',')});
          vec3 p = position;
          p.y -= uTime * (0.05 + aSeed.x * 0.13);
          p.x += sin(uTime * 0.21 + aSeed.y * 40.0) * 0.5;
          p.z += cos(uTime * 0.17 + aSeed.x * 40.0) * 0.4;
          vec3 origin = cameraPosition + vec3(0.0, 0.0, -box.z * 0.5 + 0.5);
          p = mod(p - origin + box * 0.5, box) - box * 0.5 + origin;

          vec3 away = p - uLamp;
          float near = exp(-dot(away, away) * 0.35);
          p += normalize(away + 0.001) * near * 0.35;

          vec4 mv = viewMatrix * vec4(p, 1.0);
          float d = -mv.z;
          float blur = clamp(abs(d - 8.5) / 7.5, 0.0, 1.0);
          blur = d < 8.5 ? blur * blur * 1.5 : blur * 0.45;
          float size = (0.014 + aSeed.x * aSeed.x * 0.03) * (1.0 + blur * 6.0);
          gl_PointSize = min(size * uViewHeight * uPixelRatio * 1.3 / d, 90.0 * uPixelRatio);
          gl_Position = projectionMatrix * mv;

          float living = step(0.86, aSeed.y) * smoothstep(0.12, 0.5, uDepth);
          float twinkle = safePow(0.5 + 0.5 * sin(uTime * (0.6 + aSeed.x) + aSeed.y * 60.0), 3.0);
          vColor = mix(mix(CYAN, FOAM, aSeed.x * 0.7), GLOW * 1.6, living) + GLOW * near * 1.6;
          vAlpha = (0.55 + living * twinkle * 1.4 + near * 1.2) / (1.0 + blur * 9.0);
          vAlpha *= smoothstep(0.3, 1.6, d) * visibility(d) * mix(1.0, 0.75, uDepth);
          vSoft = clamp(blur, 0.0, 1.0);
        }`,
      fragment: /* glsl */ `
        varying float vAlpha; varying float vSoft; varying vec3 vColor;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          float sharp = exp(-r * r * 4.5);
          float disc = smoothstep(1.0, 0.72, r) * (0.65 + 0.35 * smoothstep(0.3, 0.9, r));
          gl_FragColor = vec4(vColor, mix(sharp, disc, vSoft) * vAlpha);
          #include <colorspace_fragment>
        }`,
    })
    return [g, m] as const
  }, [count])
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={50} />
}
