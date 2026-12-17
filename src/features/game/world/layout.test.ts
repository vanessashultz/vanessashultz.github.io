import { describe, expect, it } from 'vitest'
import { seededRandom } from '../engine/random'
import { Vector3 } from 'three'
import { SURFACE } from '../config'
import { layoutGoldenOrb, layoutSurfaceOrbs, layoutWarpLane, MOTE_STEP } from './layout'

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

  it('strings the orbs so each is a reachable swerve from the last', () => {
    expect(motes.length).toBeGreaterThan(10)
    for (let i = 1; i < motes.length; i++) {
      expect(Math.abs(motes[i]!.x - motes[i - 1]!.x)).toBeLessThanOrEqual(
        bounds.x * MOTE_STEP + 1e-9,
      )
    }
  })

  it("lines the golden orb's escape route with stardust", () => {
    const golden = { x: 3.5, y: -1, z: -200 }
    const chase = layoutWarpLane(420, bounds, 1, golden).filter((m) => m.z < golden.z)
    expect(chase.length).toBeGreaterThan(0)
    for (const m of chase) expect(Math.hypot(m.x - golden.x, m.y - golden.y)).toBeLessThan(1)
  })

  it('is sorted nearest-first', () => {
    const zs = motes.map((m) => -m.z)
    expect(zs).toEqual(zs.toSorted((a, b) => a - b))
  })
})

describe('layoutGoldenOrb', () => {
  it('waits off to one side, inside the corridor', () => {
    const bounds = { x: 5, y: 3 }
    for (let seed = 1; seed < 20; seed++) {
      const { x, y } = layoutGoldenOrb(bounds, seed)
      expect(Math.abs(x)).toBeGreaterThan(bounds.x * 0.4)
      expect(Math.abs(x)).toBeLessThanOrEqual(bounds.x)
      expect(Math.abs(y)).toBeLessThanOrEqual(bounds.y)
    }
  })
})

describe('layoutSurfaceOrbs', () => {
  const start = new Vector3(0, 0, 1)
  const outposts = [new Vector3(1, 0, 1).normalize(), new Vector3(1, 1, 0.4).normalize()]
  const orbs = layoutSurfaceOrbs(start, outposts, 3)

  it('puts a few on each stretch, on the surface', () => {
    expect(orbs).toHaveLength(outposts.length * SURFACE.orbs.perLeg)
    for (const orb of orbs) expect(orb.length()).toBeCloseTo(1)
  })

  it('bows them off the straight line', () => {
    const middle = orbs[1]!
    const normal = new Vector3().crossVectors(start, outposts[0]!).normalize()
    expect(Math.abs(middle.dot(normal))).toBeGreaterThan(SURFACE.orbs.catchAngle)
  })
})
