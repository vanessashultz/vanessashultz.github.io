import { createStore, type Store } from '@/shared/lib/store'
import { POINTS } from './config'

/**
 * Where the voyage is:
 * warp → arrival (title over the planet) → landing → surface (outposts) → launch → warp…
 * and after the last planet, finale (her name in stars).
 */
export type Phase = 'warp' | 'arrival' | 'landing' | 'surface' | 'launch' | 'finale'

/** A points pop-up for the HUD. `id` changes on every gain so it re-animates. */
export interface Gain {
  id: number
  label: string
  points: number
}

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
  gain: Gain | null
  /** True once the finale's stars have settled into her name. */
  nameFormed: boolean
  /** The best score before this run, known once the run ends. */
  previousBest: number | null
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
    gain: null,
    nameFormed: false,
    previousBest: null,
  })
}

/** True when every outpost in `outpostIds` has been scanned. */
export const isSurveyed = (scanned: readonly string[], outpostIds: readonly string[]) =>
  outpostIds.every((id) => scanned.includes(id))

const nextGain = (state: GameState, label: string, points: number): Gain => ({
  id: (state.gain?.id ?? 0) + 1,
  label,
  points,
})

/** Actions are plain functions over the store, shared by the engine and the UI. */
export const actions = {
  setPhase(store: GameStore, phase: Phase) {
    store.set({ phase })
  },

  /** Jump toward planet `index`. */
  warpTo(store: GameStore, index: number) {
    store.set({ phase: 'warp', planetIndex: index, dockedId: null, detailsId: null })
  },

  /**
   * Docks at an outpost. The first visit scans it for points; scanning the last
   * outpost on a planet earns the survey bonus.
   */
  dock(store: GameStore, outpostId: string, planetOutposts: readonly string[]) {
    store.set((state) => {
      if (state.scanned.includes(outpostId)) return { dockedId: outpostId }
      const scanned = [...state.scanned, outpostId]
      const surveyed = planetOutposts.every((id) => scanned.includes(id))
      const points = POINTS.outpost + (surveyed ? POINTS.survey : 0)
      return {
        dockedId: outpostId,
        scanned,
        score: state.score + points,
        gain: nextGain(state, surveyed ? 'Planet surveyed' : 'Outpost scanned', points),
      }
    })
  },

  undock(store: GameStore) {
    if (store.get().dockedId !== null) store.set({ dockedId: null })
  },

  collectMote(store: GameStore) {
    store.set((state) => ({
      score: state.score + POINTS.mote,
      motesCollected: state.motesCollected + 1,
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
