import type { CSSProperties } from 'react'
import { useStore } from '@/shared/lib/store'
import { BANNER_MS } from '../config'
import { planets } from '../planets'
import type { GameStore } from '../store'
import { FlyingPoints } from './FlyingPoints'

/**
 * The moment an outpost powers on for the first time: a flash of the
 * planet's colour and a title card. Completing a planet gets a bigger one.
 */
export function IgnitionBanner({ store }: { store: GameStore }) {
  const ignition = useStore(store, (s) => s.ignition)
  const phase = useStore(store, (s) => s.phase)
  const planet = useStore(store, (s) => planets[s.planetIndex])
  const outpost = planet?.outposts.find((o) => o.id === ignition?.outpostId)
  if (!ignition || !planet || !outpost || phase !== 'surface') return null

  const surveyed = ignition.kind === 'survey'
  const duration = surveyed ? BANNER_MS.surveyed : BANNER_MS.outpost

  return (
    <div
      key={ignition.id}
      style={{ '--holo': planet.accent, '--online': `${duration}ms` } as CSSProperties}
      className="pointer-events-none absolute inset-0 z-20"
    >
      <div className="absolute inset-0 animate-[ignite-flash_1s_ease-out_both] bg-[radial-gradient(ellipse_at_50%_55%,color-mix(in_oklab,var(--holo)_45%,transparent),transparent_65%)]" />
      <div
        role="status"
        className="absolute inset-x-0 top-[20%] flex animate-[online_var(--online)_var(--ease-out-expo)_both] justify-center px-6"
      >
        {/* A soft dark backing keeps the title crisp against the flaring beam. */}
        <div className="flex flex-col items-center rounded-[50%] bg-[radial-gradient(closest-side,rgb(7_6_11/0.78),rgb(7_6_11/0.5)_60%,transparent)] px-16 py-10 text-center">
          <p className="font-mono text-[0.7rem] tracking-[0.45em] text-(--holo) uppercase sm:text-xs">
            {surveyed ? `${planet.name} · all outposts online` : 'Outpost online'}
          </p>
          <h2
            className={`mt-2 font-semibold tracking-tight text-balance ${
              surveyed ? 'text-5xl sm:text-7xl' : 'text-4xl sm:text-6xl'
            }`}
          >
            {surveyed ? 'Planet surveyed' : outpost.label}
          </h2>
          <FlyingPoints points={ignition.points} surveyed={surveyed} />
          <span className="mt-4 h-px w-64 origin-center animate-[online-line_0.9s_var(--ease-out-expo)_0.15s_both] bg-linear-to-r from-transparent via-(--holo) to-transparent" />
        </div>
      </div>
    </div>
  )
}
