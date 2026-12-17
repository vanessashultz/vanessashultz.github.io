import { Points } from 'three'
import {
  allocatePoints,
  createPointGeometry,
  createPointMaterial,
  writeColor,
} from './pointMaterial'
import { seededRandom } from '../engine/random'

const DEPTH = 420
const SPREAD = 70
export const STAR_TINTS = ['#ff2e88', '#b84dff', '#2fd4d0'] as const
export const STAR_WHITE = '#f4f2fa'

/** An endless background starfield: one buffer, one draw call, wrapped around the camera on the GPU. */
export function createStarfield(count: number) {
  const random = seededRandom(1984)
  const data = allocatePoints(count)

  for (let i = 0; i < count; i++) {
    // Keep a clear tunnel down the middle so stars never sit on the flight line.
    const angle = random() * Math.PI * 2
    const radius = 6 + Math.sqrt(random()) * SPREAD
    data.positions.set(
      [Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7, -random() * DEPTH],
      i * 3,
    )
    const tinted = random() < 0.22
    writeColor(
      data.colors,
      i,
      tinted ? (STAR_TINTS[i % STAR_TINTS.length] ?? STAR_WHITE) : STAR_WHITE,
    )
    data.sizes[i] = 0.6 + random() * random() * 2.6
    data.phases[i] = random() * Math.PI * 2
  }

  const geometry = createPointGeometry(data)
  const material = createPointMaterial({ opacity: 0.9, twinkle: 0.6, wrapDepth: DEPTH })
  const points = new Points(geometry, material)
  points.frustumCulled = false // positions are rewritten in the shader

  return {
    object: points,
    material,
    update(time: number, cameraZ: number) {
      material.uniforms.uTime!.value = time
      material.uniforms.uCameraZ!.value = cameraZ
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
