import { describe, expect, it } from 'vitest'
import { resolveInitialMode, sectionFromHash, type Environment } from './mode'

const firstVisit: Environment = {
  hash: '',
  hasSeenVoyage: false,
  reducedMotion: false,
  webgl: true,
}

describe('resolveInitialMode', () => {
  it('opens the voyage intro for a first-time visitor', () => {
    expect(resolveInitialMode(firstVisit)).toBe('intro')
  })

  it.each<[string, Partial<Environment>]>([
    ['a deep link', { hash: '#work' }],
    ['a returning visitor', { hasSeenVoyage: true }],
    ['reduced motion', { reducedMotion: true }],
    ['no WebGL', { webgl: false }],
  ])('goes straight to the site for %s', (_, overrides) => {
    expect(resolveInitialMode({ ...firstVisit, ...overrides })).toBe('site')
  })
})

describe('sectionFromHash', () => {
  it('maps known sections and the #site alias', () => {
    expect(sectionFromHash('#leadership')).toBe('leadership')
    expect(sectionFromHash('#site')).toBe('top')
  })

  it('ignores unknown hashes', () => {
    expect(sectionFromHash('#nope')).toBeUndefined()
  })
})
