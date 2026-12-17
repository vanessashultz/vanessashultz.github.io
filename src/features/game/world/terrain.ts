import type { Vector3 } from 'three'

/**
 * Continents, as a cheap sum of waves over the unit sphere. The planet shader
 * and the CPU share this exact formula, so props are only ever placed on land.
 * The shader adds noise on top for ragged coastlines; `LAND_MARGIN` keeps
 * props clear of them.
 */
export const CONTINENT_WAVES = [
  { axis: [0.83, 0.41, 0.38], frequency: 3.1, phase: 0.7, weight: 0.5 },
  { axis: [-0.32, 0.9, 0.29], frequency: 4.3, phase: 2.1, weight: 0.32 },
  { axis: [0.21, -0.35, 0.91], frequency: 5.9, phase: 4.4, weight: 0.22 },
] as const

/** Above this the ground is land. */
export const SEA_LEVEL = 0.05
export const LAND_MARGIN = 0.12

export function continent(n: Vector3): number {
  let height = 0
  for (const { axis, frequency, phase, weight } of CONTINENT_WAVES) {
    height += weight * Math.sin((n.x * axis[0] + n.y * axis[1] + n.z * axis[2]) * frequency + phase)
  }
  return height
}

const glslFloat = (value: number) => (Number.isInteger(value) ? `${value}.0` : String(value))

/** The same function in GLSL, generated from the table above so the two can't drift. */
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
