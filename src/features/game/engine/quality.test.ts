import { describe, expect, it } from 'vitest'
import { DPR_LEVELS, QualityGovernor } from './quality'

const feed = (governor: QualityGovernor, frameMs: number, frames = 90) => {
  let result: number | null = null
  for (let i = 0; i < frames; i++) result = governor.sample(frameMs) ?? result
  return result
}

describe('QualityGovernor', () => {
  it('starts at the best level the device allows', () => {
    expect(new QualityGovernor(2).dpr).toBe(1.5)
    expect(new QualityGovernor(1).dpr).toBe(1)
  })

  it('steps down when frames are slow', () => {
    const governor = new QualityGovernor(2)
    expect(feed(governor, 30)).toBe(1.25)
  })

  it('never goes below the lowest level', () => {
    const governor = new QualityGovernor(2)
    for (let i = 0; i < 10; i++) feed(governor, 40)
    expect(governor.dpr).toBe(DPR_LEVELS.at(-1))
  })

  it('climbs back only once, so it cannot oscillate', () => {
    const governor = new QualityGovernor(2)
    feed(governor, 30)
    expect(feed(governor, 8)).toBe(1.5)
    feed(governor, 30)
    expect(feed(governor, 8)).toBeNull()
  })
})
