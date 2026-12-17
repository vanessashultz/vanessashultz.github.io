import { describe, expect, it } from 'vitest'
import { seededRandom } from '../engine/random'
import { layoutWarpLane } from './layout'

describe('seededRandom', () => {
  it('repeats for the same seed', () => {
    const a = seededRandom(7)
    const b = seededRandom(7)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})

describe('layoutWarpLane', () => {
  const bounds = { x: 5, y: 3 }
  const motes = layoutWarpLane(420, bounds, 1)

  it('keeps stardust reachable and inside the corridor', () => {
    expect(motes.length).toBeGreaterThan(0)
    for (const { x, y, z } of motes) {
      expect(Math.abs(x)).toBeLessThanOrEqual(bounds.x)
      expect(Math.abs(y)).toBeLessThanOrEqual(bounds.y)
      expect(z).toBeLessThan(0)
      expect(z).toBeGreaterThan(-420)
    }
  })

  it('is sorted nearest-first', () => {
    const zs = motes.map((m) => -m.z)
    expect(zs).toEqual(zs.toSorted((a, b) => a - b))
  })
})
