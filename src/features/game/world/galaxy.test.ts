import { describe, expect, it } from 'vitest'
import { parseGalaxy } from './galaxy'

/** Builds a file in the layout `scripts/galaxy/build_galaxy.py` writes. */
function galaxyFile(stars: number, frames: number) {
  const stride = stars * 3
  const buffer = new ArrayBuffer(40 + stride * (frames + 1))
  const view = new DataView(buffer)
  new Uint8Array(buffer, 0, 4).set([...'GLXY'].map((c) => c.charCodeAt(0)))
  view.setUint32(4, stars, true)
  view.setUint32(8, frames, true)
  view.setFloat32(12, 20, true)
  ;[-1, -2, -3, 2, 4, 6].forEach((value, i) => view.setFloat32(16 + i * 4, value, true))
  const body = new Uint8Array(buffer, 40)
  body.forEach((_, i) => (body[i] = i % 256))
  return buffer
}

describe('parseGalaxy', () => {
  it('reads the box, colours and every keyframe', () => {
    const galaxy = parseGalaxy(galaxyFile(2, 3))
    expect(galaxy.stars).toBe(2)
    expect(galaxy.boxMin).toEqual([-1, -2, -3])
    expect(galaxy.boxSize).toEqual([2, 4, 6])
    expect([...galaxy.colors]).toEqual([0, 1, 2, 3, 4, 5])
    expect(galaxy.frames).toHaveLength(3)
    expect([...galaxy.frames[2]!]).toEqual([18, 19, 20, 21, 22, 23])
  })

  it('rejects a file that is not a galaxy or is cut short', () => {
    const wrong = galaxyFile(2, 3)
    new Uint8Array(wrong)[0] = 0
    expect(() => parseGalaxy(wrong)).toThrow('Not a galaxy file')
    expect(() => parseGalaxy(galaxyFile(2, 3).slice(0, 50))).toThrow('truncated')
  })
})
