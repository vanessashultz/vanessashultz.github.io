import type { CSSProperties } from 'react'
import { useStore } from '@/shared/lib/store'
import { planets } from '../planets'
import type { GameStore } from '../store'

/** The planet's name over the planet as you drop out of warp, like a ship's scan readout. */
export function ArrivalTitle({ store, onLand }: { store: GameStore; onLand: () => void }) {
  const phase = useStore(store, (s) => s.phase)
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const planet = planets[planetIndex]
  if (!planet || (phase !== 'arrival' && phase !== 'landing')) return null

  return (
    <header
      key={planet.id}
      style={{ '--accent': planet.accent } as CSSProperties}
      className={`pointer-events-none absolute inset-x-0 top-[7%] z-10 flex flex-col items-center gap-3 px-6 text-center transition-opacity duration-700 ${phase === 'landing' ? 'opacity-0' : ''}`}
    >
      <p className="animate-rise font-mono text-[0.7rem] tracking-[0.35em] text-(--accent) uppercase">
        {planet.designation}
      </p>
      <h2
        role="status"
        className="animate-rise font-display text-4xl tracking-[0.08em] text-balance uppercase [animation-delay:120ms] sm:text-6xl"
      >
        {planet.name}
      </h2>
      <p className="max-w-md animate-rise text-fg-muted [animation-delay:240ms]">
        {planet.tagline}
      </p>
      {phase === 'arrival' && (
        <button
          type="button"
          onClick={onLand}
          className="pointer-events-auto mt-2 animate-rise rounded-full px-5 py-2 font-mono text-xs tracking-[0.2em] text-fg-muted uppercase glass transition-colors [animation-delay:400ms] hover:text-fg"
        >
          Land ⏎
        </button>
      )}
    </header>
  )
}
