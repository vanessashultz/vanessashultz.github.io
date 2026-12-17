import { describe, expect, it } from 'vitest'
import { formatPeriod, splitHighlights } from './format'
import { education, leadership, profile, skills, work } from './index'
import type { Experience } from './types'

const experiences: Experience[] = [...work, ...leadership]

describe('content', () => {
  it('has unique ids across every experience and story beat', () => {
    const ids = [experiences, profile.story, education, skills].flat().map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps each list chronological so the flight path reads oldest → newest', () => {
    for (const list of [work, leadership]) {
      const starts = list.map((e) => e.period.start)
      expect(starts).toEqual(starts.toSorted())
    }
    const earned = education.map((d) => d.earned)
    expect(earned).toEqual(earned.toSorted())
  })

  it('points every logo at a local asset', () => {
    for (const { logo } of experiences) if (logo) expect(logo.src).toMatch(/^\/logos\//)
  })

  it('has balanced highlight markers', () => {
    const prose = [profile.intro, ...profile.story.flatMap((s) => s.paragraphs)]
    for (const text of prose) expect(text.split('**').length % 2).toBe(1)
  })
})

describe('skills', () => {
  it('has no empty or duplicated tools', () => {
    const all = skills.flatMap((group) => group.skills)
    expect(all.length).toBeGreaterThan(0)
    expect(new Set(all).size).toBe(all.length)
  })
})

describe('formatPeriod', () => {
  it('formats a closed range', () => {
    expect(formatPeriod({ start: '2021-05', end: '2021-08' })).toBe('May 2021 – Aug 2021')
  })

  it('formats an ongoing role', () => {
    expect(formatPeriod({ start: '2024-01', end: null })).toBe('Jan 2024 – Present')
  })

  it('prefers an explicit label', () => {
    expect(formatPeriod({ start: '2022-06', end: '2022-08', label: 'Summer 2022' })).toBe(
      'Summer 2022',
    )
  })
})

describe('splitHighlights', () => {
  it('separates marked phrases', () => {
    expect(splitHighlights('a **b** c')).toEqual([
      { text: 'a ', highlighted: false },
      { text: 'b', highlighted: true },
      { text: ' c', highlighted: false },
    ])
  })
})

describe('game card copy', () => {
  const cards = [...experiences, ...profile.story, ...education]

  it('keeps hooks to a single short line', () => {
    for (const { hook } of cards) expect(hook.length).toBeLessThanOrEqual(48)
  })

  it('has two or three short key points per card', () => {
    for (const { keyPoints } of cards) {
      expect(keyPoints.length).toBeGreaterThanOrEqual(2)
      expect(keyPoints.length).toBeLessThanOrEqual(3)
      for (const point of keyPoints) expect(point.length).toBeLessThanOrEqual(48)
    }
  })
})
