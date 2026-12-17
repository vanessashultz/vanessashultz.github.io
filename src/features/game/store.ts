import { createStore, type Store } from '@/shared/lib/store'
import { comboMultiplier, POINTS } from './config'

/**
 * Where the voyage is:
 * warp → arrival (title over the planet) → landing → surface (outposts) → launch → warp…
 * and after the last planet, finale (her name in stars).
 */
export type Phase = 'warp' | 'arrival' | 'landing' | 'surface' | 'launch' | 'finale'

export interface GameState {
  phase: Phase
  /** The planet being approached, explored or left. */
  planetIndex: number
  /** The outpost whose hologram is projecting. */
  dockedId: string | null
  /** Every outpost scanned this run, across planets. */
  scanned: readonly string[]
  /** Outpost whose full details dialog is open. */
  detailsId: string | null
  score: number
  motesCollected: number
  motesTotal: number
  /** Orbs caught in a row; a missed warp orb resets it. */
  streak: number
  /** The golden orb in the current warp. */
  golden: 'waiting' | 'fleeing' | 'caught' | 'escaped'
  goldenCaught: number
  /** The latest outpost powered on for the first time; `id` changes on every one. */
  ignition: Ignition | null
  /**
   * The outpost whose readout is open. Flight pauses until you continue;
   * only a first visit opens one.
   */
  readingId: string | null
  /** True while docked at an outpost this dock powered on (its first visit). */
  justLit: boolean
  /** True once the finale's stars have settled into her name. */
  nameFormed: boolean
  /** The best score before this run, known once the run ends. */
  previousBest: number | null
}

/**
 * Points landing with a fanfare: an outpost powering on, or (once you close
 * the last outpost's card) the whole planet surveyed. `id` changes on each.
 */
export interface Ignition {
  id: number
  kind: 'outpost' | 'survey'
  outpostId: string
  /** True when this outpost completes the planet: its survey follows the card. */
  surveyed: boolean
  points: number
}

export type GameStore = Store<GameState>

export function createGameStore(motesTotal = 0): GameStore {
  return createStore<GameState>({
    phase: 'warp',
    planetIndex: 0,
    dockedId: null,
    scanned: [],
    detailsId: null,
    score: 0,
    motesCollected: 0,
    motesTotal,
    streak: 0,
    golden: 'waiting',
    goldenCaught: 0,
    ignition: null,
    readingId: null,
    justLit: false,
    nameFormed: false,
    previousBest: null,
  })
}

/** True when every outpost in `outpostIds` has been scanned. */
export const isSurveyed = (scanned: readonly string[], outpostIds: readonly string[]) =>
  outpostIds.every((id) => scanned.includes(id))

/** Actions are plain functions over the store, shared by the engine and the UI. */
export const actions = {
  setPhase(store: GameStore, phase: Phase) {
    store.set({ phase })
  },

  /** Jump toward planet `index`. */
  warpTo(store: GameStore, index: number) {
    store.set({
      phase: 'warp',
      planetIndex: index,
      dockedId: null,
      readingId: null,
      detailsId: null,
      golden: 'waiting',
    })
  },

  /**
   * Docks at an outpost. The first visit scans it for points; scanning the last
   * outpost on a planet earns the survey bonus.
   */
  dock(store: GameStore, outpostId: string, planetOutposts: readonly string[]) {
    store.set((state) => {
      if (state.scanned.includes(outpostId)) {
        return { dockedId: outpostId, justLit: false }
      }
      const scanned = [...state.scanned, outpostId]
      const surveyed = planetOutposts.every((id) => scanned.includes(id))
      return {
        dockedId: outpostId,
        readingId: outpostId,
        scanned,
        score: state.score + POINTS.outpost,
        ignition: {
          id: (state.ignition?.id ?? 0) + 1,
          kind: 'outpost',
          outpostId,
          surveyed,
          points: POINTS.outpost,
        },
        justLit: true,
      }
    })
  },

  /**
   * Closes the outpost card and lets the ship fly on. Closing the planet's
   * last card is when it counts as surveyed, and the bonus lands.
   */
  continueFlight(store: GameStore) {
    store.set((state) => {
      if (state.readingId === null) return {}
      const { ignition } = state
      if (ignition?.kind !== 'outpost' || !ignition.surveyed) return { readingId: null }
      return {
        readingId: null,
        score: state.score + POINTS.survey,
        ignition: { ...ignition, id: ignition.id + 1, kind: 'survey', points: POINTS.survey },
      }
    })
  },

  undock(store: GameStore) {
    if (store.get().dockedId !== null) store.set({ dockedId: null })
  },

  /** Catches an orb, scored at the current combo, and extends the streak. */
  collectMote(store: GameStore) {
    store.set((state) => ({
      score: state.score + POINTS.mote * comboMultiplier(state.streak),
      motesCollected: state.motesCollected + 1,
      streak: state.streak + 1,
    }))
  },

  /** A warp orb flew past uncaught: the combo is over. */
  missMote(store: GameStore) {
    if (store.get().streak !== 0) store.set({ streak: 0 })
  },

  setGolden(store: GameStore, golden: 'fleeing' | 'escaped') {
    if (store.get().golden !== golden) store.set({ golden })
  },

  catchGolden(store: GameStore) {
    store.set((state) => ({
      golden: 'caught',
      goldenCaught: state.goldenCaught + 1,
      score: state.score + POINTS.golden,
    }))
  },

  openDetails(store: GameStore, outpostId: string) {
    store.set({ detailsId: outpostId })
  },

  closeDetails(store: GameStore) {
    store.set({ detailsId: null })
  },

  startFinale(store: GameStore) {
    store.set({ phase: 'finale', dockedId: null, detailsId: null })
  },

  nameFormed(store: GameStore, previousBest: number) {
    store.set({ nameFormed: true, previousBest })
  },
}
