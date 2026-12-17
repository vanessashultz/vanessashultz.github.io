import { describe, expect, it } from 'vitest'
import { lensOffset, type LensShape } from './liquidLens'

const pill: LensShape = { width: 400, height: 60, radius: 30, bezel: 16 }
const card: LensShape = { width: 600, height: 400, radius: 24, bezel: 20 }

describe('lensOffset', () => {
  it('leaves the flat face of the glass alone', () => {
    expect(lensOffset(200, 30, pill)).toEqual([0, 0])
    expect(lensOffset(300, 200, card)).toEqual([0, 0])
  })

  it('pulls the backdrop inward across the bezel', () => {
    const [leftX] = lensOffset(2, 200, card)
    const [rightX] = lensOffset(598, 200, card)
    const [, topY] = lensOffset(300, 2, card)
    expect(leftX).toBeGreaterThan(0.5)
    expect(rightX).toBeLessThan(-0.5)
    expect(topY).toBeGreaterThan(0.5)
  })

  it('bends hardest at the rim and eases off towards the face', () => {
    const [rim] = lensOffset(1, 200, card)
    const [inner] = lensOffset(15, 200, card)
    expect(rim).toBeGreaterThan(inner)
    expect(inner).toBeGreaterThan(0)
  })

  it('follows the curve of a rounded corner diagonally', () => {
    const [dx, dy] = lensOffset(10, 10, card)
    expect(dx).toBeGreaterThan(0)
    expect(dy).toBeGreaterThan(0)
    expect(dx).toBeCloseTo(dy)
  })

  it('stays within the unit range', () => {
    for (const [x, y] of [
      [0.1, 30],
      [200, 0.1],
      [399.9, 59.9],
    ] as const) {
      for (const value of lensOffset(x, y, pill)) expect(Math.abs(value)).toBeLessThanOrEqual(1)
    }
  })
})
