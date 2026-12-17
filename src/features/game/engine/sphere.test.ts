import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { advance, angularDistance, bearingTo, createPose, layoutTrail, turn } from './sphere'

const start = () => createPose(new Vector3(0, 0, 1), new Vector3(0, 1, 0))

describe('advance', () => {
  it('moves along a great circle and comes back around', () => {
    const pose = start()
    advance(pose, Math.PI / 2)
    expect(pose.up.y).toBeCloseTo(1)
    advance(pose, Math.PI * 1.5)
    expect(pose.up.z).toBeCloseTo(1)
  })

  it('keeps the heading tangent to the surface', () => {
    const pose = start()
    for (let i = 0; i < 500; i++) {
      advance(pose, 0.03)
      turn(pose, 0.01)
    }
    expect(Math.abs(pose.heading.dot(pose.up))).toBeLessThan(1e-6)
    expect(pose.up.length()).toBeCloseTo(1)
  })
})

describe('bearingTo', () => {
  it('is zero straight ahead and signed to either side', () => {
    const pose = start()
    expect(bearingTo(pose, new Vector3(0, 1, 1).normalize())).toBeCloseTo(0)
    // Facing +Y with up +Z, left is -X.
    expect(bearingTo(pose, new Vector3(-1, 0, 1).normalize())).toBeCloseTo(Math.PI / 2)
    expect(bearingTo(pose, new Vector3(1, 0, 1).normalize())).toBeCloseTo(-Math.PI / 2)
  })

  it('agrees with turn: turning by the bearing faces the target', () => {
    const pose = start()
    const target = new Vector3(0.4, -0.3, 1).normalize()
    turn(pose, bearingTo(pose, target))
    expect(bearingTo(pose, target)).toBeCloseTo(0)
  })
})

describe('layoutTrail', () => {
  it('spaces outposts out and keeps the layout stable', () => {
    const points = layoutTrail(7, start(), 0.95, 3)
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        expect(angularDistance(points[i]!, points[j]!)).toBeGreaterThan(0.4)
      }
    }
    expect(layoutTrail(7, start(), 0.95, 3)).toEqual(points)
  })
})
