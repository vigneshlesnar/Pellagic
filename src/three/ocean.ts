import { AdditiveBlending, Color, NormalBlending, ShaderMaterial, Vector3, type IUniform, type ShaderMaterialParameters } from 'three'

/** Uniforms shared by reference across every custom material in the scene. */
export const ocean = {
  uTime: { value: 0 },
  uDepth: { value: 0 },
  uFog: { value: new Color('#063B55') },
  uLamp: { value: new Vector3(0, 0, 0) },
  uPixelRatio: { value: 1 },
  uViewHeight: { value: 900 },
}

export const PALETTE = {
  abyss: new Color('#020B18'),
  navy: new Color('#061D35'),
  ocean: new Color('#063B55'),
  cyan: new Color('#00C8D9'),
  glow: new Color('#72E8E3'),
  white: new Color('#E9F5F5'),
}

const PRELUDE = /* glsl */ `
uniform float uTime;
uniform float uDepth;
uniform vec3 uFog;
uniform vec3 uLamp;
uniform float uPixelRatio;
uniform float uViewHeight;
const vec3 CYAN = vec3(0.0, 0.578, 0.694);
const vec3 GLOW = vec3(0.168, 0.807, 0.768);
const vec3 FOAM = vec3(0.815, 0.913, 0.913);

/* Interpolation can push a base a hair below zero, and one NaN pixel would flood the bloom pass. */
float safePow(float x, float e) { return pow(max(x, 0.0), e); }

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.28 + noise(p * 4.1 + 3.7) * 0.17; }
/* Bright, drifting cells of refracted light. */
float caustic(vec2 p, float t) {
  mat2 m = mat2(-0.667, -0.333, 0.667, -0.667) * 1.5;
  float c = 1.0;
  vec2 q = p;
  for (int i = 0; i < 3; i++) {
    q = m * q + vec2(t * 0.21, -t * 0.17);
    c = min(c, length(0.5 - fract(q * 0.5)));
  }
  return safePow(c * 1.35, 5.0) * 6.0;
}
/* 1 close to the camera, 0 lost in the water. */
float visibility(float d) { float f = d * 0.046; return exp(-f * f); }
`

type Options = {
  vertex: string
  fragment: string
  uniforms?: Record<string, IUniform>
  blend?: 'add' | 'premultiplied' | 'opaque'
} & Pick<ShaderMaterialParameters, 'side' | 'depthTest' | 'defines'>

/** Builds a material that already knows about time, depth, fog and the visitor's lamp. */
export function oceanMaterial({ vertex, fragment, uniforms, blend = 'add', ...rest }: Options) {
  const transparent = blend !== 'opaque'
  const material = new ShaderMaterial({
    vertexShader: PRELUDE + vertex,
    fragmentShader: PRELUDE + fragment,
    uniforms: { ...ocean, ...uniforms },
    transparent,
    depthWrite: !transparent,
    blending: blend === 'add' ? AdditiveBlending : NormalBlending,
    premultipliedAlpha: blend === 'premultiplied',
    ...rest,
  })
  material.forceSinglePass = false
  return material
}

/** Small seeded generator so the ocean looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
