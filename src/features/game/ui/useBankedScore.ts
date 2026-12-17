import { useEffect, useState } from 'react'
import { useStore } from '@/shared/lib/store'
import { POINTS_FLY } from '../config'
import type { GameStore } from '../store'

/**
 * The score as the HUD shows it. The store adds an outpost's points the moment
 * you dock; on screen they're held back until they've flown in from its title,
 * then counted up. `landed` is the id of the last ignition whose points arrived.
 */
export function useBankedScore(store: GameStore) {
  const score = useStore(store, (s) => s.score)
  const ignition = useStore(store, (s) => s.ignition)
  const [landed, setLanded] = useState(ignition?.id ?? 0)
  const [counting, setCounting] = useState<number | null>(null)

  useEffect(() => {
    if (!ignition || ignition.id === landed) return
    let frame = 0
    const timer = window.setTimeout(() => {
      const from = store.get().score - ignition.points
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / POINTS_FLY.count)
        setCounting(Math.round(from + ignition.points * (1 - (1 - t) ** 3)))
        if (t < 1) {
          frame = requestAnimationFrame(tick)
        } else {
          setCounting(null)
          setLanded(ignition.id)
        }
      }
      frame = requestAnimationFrame(tick)
    }, POINTS_FLY.delay + POINTS_FLY.flight)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [store, ignition, landed])

  const inFlight = ignition !== null && ignition.id !== landed
  const value = counting ?? (inFlight ? score - ignition.points : score)
  return { value, landed }
}
