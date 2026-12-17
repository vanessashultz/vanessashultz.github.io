import type { CSSProperties } from 'react'
import { useStore } from '@/shared/lib/store'
import { POINTS } from '../config'
import type { GameStore } from '../store'

/** Tells you the golden orb is running, and whether you caught it. */
export function GoldenCallout({ store }: { store: GameStore }) {
  const golden = useStore(store, (s) => s.golden)
  const phase = useStore(store, (s) => s.phase)
  if (phase !== 'warp' || golden === 'waiting') return null

  if (golden === 'fleeing') {
    return (
      <p
        role="status"
        className="pointer-events-none absolute inset-x-0 top-[24%] z-10 animate-rise text-center"
      >
        <span className="font-mono text-xs tracking-[0.3em] text-amber-300 uppercase">
          Golden orb · +{POINTS.golden}
        </span>
        <span className="mt-1 block text-sm text-fg-muted">
          Steer close; boost to reel it in.
        </span>
      </p>
    )
  }

  return (
    <p
      key={golden}
      role="status"
      style={{ '--online': '1600ms' } as CSSProperties}
      className="pointer-events-none absolute inset-x-0 top-[24%] z-10 animate-[online_var(--online)_var(--ease-out-expo)_both] text-center"
    >
      {golden === 'caught' ? (
        <span className="font-mono text-2xl font-semibold text-amber-300">
          Caught it! +{POINTS.golden}
        </span>
      ) : (
        <span className="text-sm text-fg-subtle">It got away. Next time!</span>
      )}
    </p>
  )
}
