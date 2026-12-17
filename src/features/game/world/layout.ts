import { seededRandom } from '../engine/random'

export interface MotePosition {
  x: number
  y: number
  z: number
}

const MOTES_PER_TRAIL = 8
const MOTE_SPACING = 5

/**
 * Stardust for one warp: short curving trails spread down the corridor, each
 * one a little swoop to chase. Sorted nearest-first so the engine can walk it.
 */
export function layoutWarpLane(
  length: number,
  bounds: { x: number; y: number },
  seed: number,
): MotePosition[] {
  const random = seededRandom(seed)
  const motes: MotePosition[] = []
  const trails = Math.floor((length - 120) / 70)
  for (let t = 0; t < trails; t++) {
    const startZ = -60 - t * 70
    const from = { x: (random() * 2 - 1) * bounds.x, y: (random() * 2 - 1) * bounds.y }
    const to = { x: (random() * 2 - 1) * bounds.x, y: (random() * 2 - 1) * bounds.y }
    for (let i = 0; i < MOTES_PER_TRAIL; i++) {
      const k = i / (MOTES_PER_TRAIL - 1)
      const ease = k * k * (3 - 2 * k)
      motes.push({
        x: from.x + (to.x - from.x) * ease,
        y: from.y + (to.y - from.y) * ease,
        z: startZ - i * MOTE_SPACING,
      })
    }
  }
  return motes
}
