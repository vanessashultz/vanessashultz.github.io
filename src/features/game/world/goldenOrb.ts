import { gsap } from 'gsap'
import { Points, type Vector3 } from 'three'
import {
  allocatePoints,
  createPointGeometry,
  createPointMaterial,
  writeColor,
} from './pointMaterial'

const CORE_SIZE = 64
/** A long, soft, rippling tail: it's alive, and it's running. */
const TRAIL = 30
const TRAIL_SPACING = 0.9

/** The runaway golden wisp: a bright head with a long rippling tail, one draw call. */
export function createGoldenOrb() {
  const count = 1 + TRAIL
  const data = allocatePoints(count)
  for (let i = 0; i < count; i++) {
    // White-hot head, cooling through gold to amber down the tail.
    writeColor(data.colors, i, i === 0 ? '#fff6d6' : i < count / 3 ? '#ffd255' : '#ff9a3c')
    data.sizes[i] = tailSize(i)
    data.phases[i] = i
  }
  const geometry = createPointGeometry(data)
  const material = createPointMaterial({ twinkle: 0.25 })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  const sizes = geometry.getAttribute('aSize')
  const positions = geometry.getAttribute('position')
  let speed = 0
  let clock = 0
  /** Where it is, so the tail can keep rippling between moves. */
  const at = { x: 0, y: 0, z: 0 }
  let collecting = false

  function place(x: number, y: number, z: number) {
    // Even at rest the tail drifts a little; running, it streams out behind.
    const stretch = 0.35 + 0.65 * Math.min(1, speed / 40)
    for (let i = 0; i < count; i++) {
      const along = i / count
      // A slow ripple down the tail, growing toward its tip.
      const sway = along * along * 0.9
      data.positions.set(
        [
          x + Math.sin(clock * 3.1 - i * 0.45) * sway,
          y + Math.cos(clock * 2.3 - i * 0.38) * sway * 0.6,
          z + i * TRAIL_SPACING * stretch,
        ],
        i * 3,
      )
    }
    positions.needsUpdate = true
  }

  return {
    object: points,
    material,

    /** Moves it to (x, y, z); `velocity` stretches the tail. */
    moveTo(x: number, y: number, z: number, velocity: number) {
      speed = velocity
      Object.assign(at, { x, y, z })
      place(x, y, z)
    },

    /** Whooshes into the ship and goes out. */
    collect(target: Vector3) {
      const from = data.positions.slice(0, 3)
      const pull = { t: 0 }
      collecting = true
      gsap.to(pull, {
        t: 1,
        duration: 0.35,
        ease: 'power2.in',
        onUpdate: () => {
          const { t } = pull
          speed = 0
          place(
            from[0]! + (target.x - from[0]!) * t,
            from[1]! + (target.y - from[1]!) * t,
            from[2]! + (target.z - from[2]!) * t,
          )
          for (let i = 0; i < count; i++) {
            data.sizes[i] = tailSize(i) * (1 + 1.4 * Math.sin(t * Math.PI)) * (1 - t * t)
          }
          sizes.needsUpdate = true
        },
      })
    },

    /** Fades out where it is: it got away. */
    escape() {
      gsap.to(material.uniforms.uOpacity!, { value: 0, duration: 0.6 })
    },

    update(time: number) {
      clock = time
      material.uniforms.uTime!.value = time
      if (!collecting) place(at.x, at.y, at.z)
    },

    dispose() {
      gsap.killTweensOf(material.uniforms.uOpacity!)
      geometry.dispose()
      material.dispose()
    },
  }
}

/** The head is biggest; the tail thins out toward its tip. */
function tailSize(i: number) {
  if (i === 0) return CORE_SIZE
  const along = i / (TRAIL + 1)
  return CORE_SIZE * 0.85 * (1 - along) ** 1.2
}
