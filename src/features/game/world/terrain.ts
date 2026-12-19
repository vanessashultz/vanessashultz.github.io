/**
 * Continents for the procedural planet shader, as a cheap sum of waves over
 * the unit sphere. The shader adds noise on top for ragged coastlines.
 */
export const CONTINENT_WAVES = [
  { axis: [0.83, 0.41, 0.38], frequency: 3.1, phase: 0.7, weight: 0.5 },
  { axis: [-0.32, 0.9, 0.29], frequency: 4.3, phase: 2.1, weight: 0.32 },
  { axis: [0.21, -0.35, 0.91], frequency: 5.9, phase: 4.4, weight: 0.22 },
] as const

/** Above this the ground is land. */
export const SEA_LEVEL = 0.05

const glslFloat = (value: number) => (Number.isInteger(value) ? `${value}.0` : String(value))

/** `continent()` in GLSL, generated from the table above. */
export const CONTINENT_GLSL = /* glsl */ `
float continent(vec3 n) {
  float h = 0.0;
${CONTINENT_WAVES.map(
  ({ axis, frequency, phase, weight }) =>
    `  h += ${glslFloat(weight)} * sin(dot(n, vec3(${axis.map(glslFloat).join(', ')})) * ${glslFloat(frequency)} + ${glslFloat(phase)});`,
).join('\n')}
  return h;
}
const float SEA_LEVEL = ${glslFloat(SEA_LEVEL)};
`
