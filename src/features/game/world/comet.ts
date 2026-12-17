import { gsap } from 'gsap'
import { Color, Group, Points } from 'three'
import {
  allocatePoints,
  createPointGeometry,
  createPointMaterial,
  writeColor,
} from './pointMaterial'

const TRAIL_LENGTH = 48
const HEAD_COLOR = '#fff4fb'
const TRAIL_FROM = new Color('#ff2e88')
const TRAIL_TO = new Color('#2fd4d0')

/**
 * A bright head with a pink → teal trail that follows its past positions:
 * the ship's engine glow. `scale` sizes the glow to the camera distance.
 */
export function createComet(scale = 1) {
  const group = new Group()

  const headData = allocatePoints(2)
  writeColor(headData.colors, 0, HEAD_COLOR)
  writeColor(headData.colors, 1, '#ff2e88')
  const haloSize = 22 * scale
  headData.sizes.set([7 * scale, haloSize])
  const headGeometry = createPointGeometry(headData)
  const headMaterial = createPointMaterial({ twinkle: 0.15 })
  const head = new Points(headGeometry, headMaterial)
  head.frustumCulled = false
  group.add(head)

  const trailData = allocatePoints(TRAIL_LENGTH)
  const blended = new Color()
  for (let i = 0; i < TRAIL_LENGTH; i++) {
    const t = i / (TRAIL_LENGTH - 1)
    writeColor(trailData.colors, i, blended.copy(TRAIL_FROM).lerp(TRAIL_TO, t))
    trailData.sizes[i] = (9 * (1 - t) ** 1.4 + 0.5) * scale
    trailData.phases[i] = i
  }
  const trailGeometry = createPointGeometry(trailData)
  const trailMaterial = createPointMaterial({ opacity: 0.8 })
  const trail = new Points(trailGeometry, trailMaterial)
  trail.frustumCulled = false
  group.add(trail)

  const positionAttribute = trailGeometry.getAttribute('position')
  let primed = false
  const halo = { size: haloSize }

  return {
    object: group,
    materials: [headMaterial, trailMaterial],

    /** Moves the head and shifts the trail one step behind it. */
    update(x: number, y: number, z: number, time: number) {
      headData.positions.set([x, y, z, x, y, z])
      headGeometry.getAttribute('position').needsUpdate = true
      headMaterial.uniforms.uTime!.value = time

      const trailPositions = trailData.positions
      if (!primed) {
        for (let i = 0; i < TRAIL_LENGTH; i++) trailPositions.set([x, y, z], i * 3)
        primed = true
      }
      trailPositions.copyWithin(3, 0, (TRAIL_LENGTH - 1) * 3)
      trailPositions.set([x, y, z], 0)
      positionAttribute.needsUpdate = true
    },

    /** A quick flare of the halo: feedback for picking something up. */
    pulse(strength = 1) {
      halo.size = haloSize * (1 + 0.65 * strength)
      gsap.to(halo, {
        size: haloSize,
        duration: 0.4,
        ease: 'power2.out',
        overwrite: true,
        onUpdate: () => {
          headData.sizes[1] = halo.size
          headGeometry.getAttribute('aSize').needsUpdate = true
        },
      })
    },

    fadeOut() {
      for (const material of [headMaterial, trailMaterial]) {
        gsap.to(material.uniforms.uOpacity!, { value: 0, duration: 1.2, ease: 'power2.out' })
      }
    },

    /** Snaps the whole trail to the head, e.g. after a jump. */
    reset() {
      primed = false
    },

    dispose() {
      headGeometry.dispose()
      headMaterial.dispose()
      trailGeometry.dispose()
      trailMaterial.dispose()
    },
  }
}
