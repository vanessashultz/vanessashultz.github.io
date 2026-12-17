import { describe, expect, it } from 'vitest'
import { POINTS } from './config'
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

  it('awards the survey bonus for the last outpost on a planet', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    actions.dock(store, 'b', planet)
    const state = store.get()
    expect(state.score).toBe(POINTS.outpost * 2 + POINTS.survey)
    expect(state.gain?.label).toBe('Planet surveyed')
    expect(isSurveyed(state.scanned, planet)).toBe(true)
  })

  it('gives every gain a fresh id so the pop-up replays', () => {
    const store = createGameStore()
    actions.dock(store, 'a', planet)
    const first = store.get().gain?.id
    actions.dock(store, 'b', planet)
    expect(store.get().gain?.id).not.toBe(first)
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
})

describe('finale', () => {
  it('records the previous best when the name forms', () => {
    const store = createGameStore()
    actions.startFinale(store)
    actions.nameFormed(store, 1200)
    expect(store.get()).toMatchObject({ phase: 'finale', nameFormed: true, previousBest: 1200 })
  })
})
