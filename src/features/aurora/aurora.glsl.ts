/** A single triangle that covers the viewport: cheaper than a two-triangle quad. */
export const vertexShader = /* glsl */ `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

/**
 * Domain-warped fbm noise tinted pink → violet → teal over near-black ink.
 * Rendered at reduced resolution; the soft look hides the upscale.
 */
export const fragmentShader = /* glsl */ `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;    // 0..1, smoothed on the CPU
uniform float uIntensity; // 0..1, used to fade out on scroll

out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  mat2 rotate = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = rotate * p * 2.02;
    amplitude *= 0.5;
  }
  return value;
}

const vec3 INK = vec3(0.027, 0.024, 0.043);
const vec3 VIOLET = vec3(0.62, 0.22, 1.0);
const vec3 PINK = vec3(1.0, 0.16, 0.52);
const vec3 TEAL = vec3(0.12, 0.82, 0.8);

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  vec2 pointer = (uPointer - 0.5) * vec2(aspect, 1.0);
  float t = uTime * 0.035;

  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 3.1));
  vec2 r = vec2(
    fbm(p * 1.5 + 2.2 * q + vec2(1.7, 9.2) + t * 1.4),
    fbm(p * 1.5 + 2.2 * q + vec2(8.3, 2.8) - t)
  );
  float field = fbm(p * 1.1 + 2.6 * r + pointer * 0.35);

  vec3 tint = mix(VIOLET, PINK, smoothstep(0.35, 0.75, q.x));
  tint = mix(tint, TEAL, smoothstep(0.5, 0.85, r.y));

  float glow = smoothstep(0.22, 0.85, field);
  float vignette = smoothstep(1.5, 0.1, length(p * vec2(0.8, 1.1)));
  float spotlight = smoothstep(0.7, 0.0, length(p - pointer));
  float light = glow * glow * 1.25 * vignette + 0.05 * vignette + spotlight * 0.12;

  vec3 color = INK + tint * light * uIntensity;
  color += (hash(gl_FragCoord.xy + t) - 0.5) / 255.0; // dither away banding

  outColor = vec4(color, 1.0);
}
`
