import { describe, expect, it } from 'vitest'
import { COMBO, POINTS } from './config'
import { actions, createGameStore, isSurveyed } from './store'

const planet = ['a', 'b'] as const

describe('docking', () => {
  it('scans a new outpost once, for points', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.undock(store)
    actions.dock(store, 'a', planet)
    expect(store.get()).toMatchObject({ dockedId: 'a', scanned: ['a'], score: POINTS.outpost })
  })

  it('gives the last outpost its own moment, then the survey once its card is closed', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.continueFlight(store)
    actions.dock(store, 'b', planet)
    expect(store.get().score).toBe(POINTS.outpost * 2)
    expect(store.get().ignition).toMatchObject({
      kind: 'outpost',
      outpostId: 'b',
      surveyed: true,
      points: POINTS.outpost,
    })

    actions.continueFlight(store)
    const state = store.get()
    expect(state.score).toBe(POINTS.outpost * 2 + POINTS.survey)
    expect(state.ignition).toMatchObject({ kind: 'survey', points: POINTS.survey })
    expect(isSurveyed(state.scanned, planet)).toBe(true)

    // Only once.
    actions.continueFlight(store)
    expect(store.get().score).toBe(POINTS.outpost * 2 + POINTS.survey)
  })
})

describe('reading', () => {
  it('opens the readout on a first visit and holds it until you continue', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.undock(store)
    expect(store.get().readingId).toBe('a')
    actions.continueFlight(store)
    expect(store.get().readingId).toBeNull()
  })

  it('does not stop you again at an outpost already lit', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.continueFlight(store)
    actions.undock(store)
    actions.dock(store, 'a', planet)
    expect(store.get().readingId).toBeNull()
  })
})

describe('ignition', () => {
  it('powers an outpost on only on its first visit', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    const first = store.get().ignition
    expect(first).toMatchObject({ outpostId: 'a', surveyed: false })
    expect(store.get().justLit).toBe(true)

    actions.undock(store)
    actions.dock(store, 'a', planet)
    expect(store.get().ignition).toBe(first)
    expect(store.get().justLit).toBe(false)
  })

  it('marks the ignition that completes a planet', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.dock(store, 'b', planet)
    expect(store.get().ignition).toMatchObject({ outpostId: 'b', surveyed: true })
    expect(store.get().ignition?.id).toBe(2)
  })
})

describe('warping', () => {
  it('clears the docked outpost and any open details', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.openDetails(store, 'a')
    actions.warpTo(store, 1)
    expect(store.get()).toMatchObject({
      phase: 'warp',
      planetIndex: 1,
      dockedId: null,
      detailsId: null,
    })
  })
})

describe('stardust', () => {
  it('scores each pickup', () => {
    const store = createGameStore(20)
    actions.collectMote(store)
    actions.collectMote(store)
    expect(store.get()).toMatchObject({
      score: POINTS.mote * 2,
      motesCollected: 2,
      motesTotal: 20,
    })
  })

  it('builds a combo: every few in a row raises the multiplier', () => {
    const store = createGameStore()
    for (let i = 0; i < COMBO.step; i++) actions.collectMote(store)
    expect(store.get().score).toBe(POINTS.mote * COMBO.step)
    actions.collectMote(store)
    expect(store.get().score).toBe(POINTS.mote * COMBO.step + POINTS.mote * 2)
  })

  it('caps the multiplier', () => {
    const store = createGameStore()
    for (let i = 0; i < COMBO.step * (COMBO.max + 2); i++) actions.collectMote(store)
    const before = store.get().score
    actions.collectMote(store)
    expect(store.get().score - before).toBe(POINTS.mote * COMBO.max)
  })

  it('a miss ends the combo', () => {
    const store = createGameStore()
    for (let i = 0; i < COMBO.step + 1; i++) actions.collectMote(store)
    actions.missMote(store)
    const before = store.get().score
    actions.collectMote(store)
    expect(store.get()).toMatchObject({ score: before + POINTS.mote, streak: 1 })
  })
})

describe('golden orb', () => {
  it('scores once caught and resets for the next warp', () => {
    const store = createGameStore()
    actions.setGolden(store, 'fleeing')
    actions.catchGolden(store)
    expect(store.get()).toMatchObject({ golden: 'caught', goldenCaught: 1, score: POINTS.golden })
    actions.warpTo(store, 1)
    expect(store.get().golden).toBe('waiting')
  })
})

describe('finale', () => {
  it('records the previous best when the name forms', () => {
    const store = createGameStore()
    actions.startFinale(store)
    actions.nameFormed(store, 1200)
    expect(store.get()).toMatchObject({ phase: 'finale', nameFormed: true, previousBest: 1200 })
  })
})
