import { gsap } from 'gsap'
import { Points } from 'three'
import type { MotePosition } from './layout'
import {
  allocatePoints,
  createPointGeometry,
  createPointMaterial,
  writeColor,
} from './pointMaterial'

const MOTE_SIZE = 3.2
const COLORS = ['#ffd6ec', '#c9fbf8', '#ead9ff'] as const

/** All stardust in a single draw call. Collecting a mote shrinks it to nothing. */
export function createStardust(motes: readonly MotePosition[]) {
  const data = allocatePoints(motes.length)
  motes.forEach(({ x, y, z }, i) => {
    data.positions.set([x, y, z], i * 3)
    writeColor(data.colors, i, COLORS[i % COLORS.length] ?? '#ffffff')
    data.sizes[i] = MOTE_SIZE
    data.phases[i] = i * 0.7
  })

  const geometry = createPointGeometry(data)
  const material = createPointMaterial({ twinkle: 0.4 })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  const sizeAttribute = geometry.getAttribute('aSize')

  return {
    object: points,
    material,

    collect(index: number) {
      const size = { value: MOTE_SIZE }
      gsap.to(size, {
        value: 0,
        duration: 0.35,
        ease: 'back.in(3)',
        onUpdate: () => {
          data.sizes[index] = size.value * 1.8
          sizeAttribute.needsUpdate = true
        },
      })
    },

    update(time: number) {
      material.uniforms.uTime!.value = time
    },

    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
