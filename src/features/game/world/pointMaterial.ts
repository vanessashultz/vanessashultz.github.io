import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  Vector3,
} from 'three'

const vertexShader = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;

uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
uniform float uTwinkle;
#ifdef WRAP_Z
uniform float uCameraZ;
uniform float uDepth;
#endif
#ifdef MORPH
// Baked animation: two keyframes, normalized to 0..1 inside a box, blended by uMorph.
attribute vec3 aFrom;
attribute vec3 aTo;
// A fixed nudge within one quantization step, so the stars don't line up on a grid.
attribute vec3 aJitter;
uniform float uMorph;
uniform vec3 uBoxMin;
uniform vec3 uBoxSize;
#endif

varying vec3 vColor;
varying float vAlpha;

const float MIN_SIZE = 2.5;

void main() {
#ifdef MORPH
  vec3 p = uBoxMin + (mix(aFrom, aTo, uMorph) + aJitter / 255.0) * uBoxSize;
#else
  vec3 p = position;
#endif
#ifdef WRAP_Z
  // Keep stars in a fixed-depth slab ahead of the camera: an endless field from one buffer.
  p.z = uCameraZ - mod(uCameraZ - p.z, uDepth);
#endif
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float depth = -mv.z;
  float size = min(aSize * uPixelRatio * (60.0 / depth), 72.0);
  // Below a couple of pixels a point snaps between whole pixels and flickers as it moves.
  // Draw it at MIN_SIZE and dim it to match its true area, so it glides smoothly instead.
  gl_PointSize = max(size, MIN_SIZE);
  float coverage = min(size / MIN_SIZE, 1.0);

  float twinkle = mix(1.0, 0.55 + 0.45 * sin(uTime * 1.7 + aPhase), uTwinkle);
  float nearFade = smoothstep(0.5, 6.0, depth);
  float farFade = 1.0;
#ifdef WRAP_Z
  // Fade in from the far edge of the slab rather than popping in where it wraps.
  farFade = 1.0 - smoothstep(uDepth * 0.7, uDepth, depth);
#endif
  vColor = aColor;
  vAlpha = uOpacity * twinkle * nearFade * farFade * coverage * coverage;
}
`

const fragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
uniform float uGlow;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float halo = smoothstep(0.5, 0.0, d);
  float core = smoothstep(0.14, 0.0, d);
  float brightness = halo * halo * uGlow + core;
  gl_FragColor = vec4(vColor * brightness, min(brightness, 1.0) * vAlpha);
}
`

interface PointMaterialOptions {
  opacity?: number
  twinkle?: number
  /** Wrap Z around the camera; for the endless background starfield. */
  wrapDepth?: number
  /** Multiplier for the soft halo; leave at 1 for ordinary stars. */
  glow?: number
  /** Blend baked keyframes from the `aFrom` and `aTo` attributes; see `galaxy.ts`. */
  morph?: boolean
}

/** Soft, additive, glowing points: one shader for stars, stardust, the engine glow and the finale. */
export function createPointMaterial({
  opacity = 1,
  twinkle = 0,
  wrapDepth,
  glow = 1,
  morph = false,
}: PointMaterialOptions = {}) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: { ...(wrapDepth ? { WRAP_Z: '' } : {}), ...(morph ? { MORPH: '' } : {}) },
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uOpacity: { value: opacity },
      uTwinkle: { value: twinkle },
      uGlow: { value: glow },
      uCameraZ: { value: 0 },
      uDepth: { value: wrapDepth ?? 0 },
      uMorph: { value: 0 },
      uBoxMin: { value: new Vector3() },
      uBoxSize: { value: new Vector3(1, 1, 1) },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
}

export interface PointData {
  positions: Float32Array
  colors: Float32Array
  sizes: Float32Array
  phases: Float32Array
}

export function allocatePoints(count: number): PointData {
  return {
    positions: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    sizes: new Float32Array(count),
    phases: new Float32Array(count),
  }
}

export function createPointGeometry({
  positions,
  colors,
  sizes,
  phases,
}: PointData): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new BufferAttribute(phases, 1))
  return geometry
}

const scratch = new Color()

export function writeColor(target: Float32Array, index: number, color: string | Color): void {
  const c = typeof color === 'string' ? scratch.set(color) : color
  target[index * 3] = c.r
  target[index * 3 + 1] = c.g
  target[index * 3 + 2] = c.b
}
