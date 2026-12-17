import type { CSSProperties } from 'react'
import { useStore } from '@/shared/lib/store'
import { POINTS } from '../config'
import { planets } from '../planets'
import type { GameStore } from '../store'
import type { AnchorRegistry } from './anchors'

/** Name tags floating over each beacon, so you can see where to fly next. */
export function OutpostTags({ store, anchors }: { store: GameStore; anchors: AnchorRegistry }) {
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const scanned = useStore(store, (s) => s.scanned)
  const planet = planets[planetIndex]
  if (!planet) return null

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {planet.outposts.map((outpost) => {
        const done = scanned.includes(outpost.id)
        return (
          <div
            key={outpost.id}
            ref={anchors.ref(outpost.id)}
            data-visible="false"
            style={{ '--accent': planet.accent } as CSSProperties}
            className="absolute top-0 left-0 transition-opacity duration-300 data-[visible=false]:opacity-0"
          >
            <span
              className={`block -translate-x-1/2 -translate-y-full rounded-full px-3 py-1 font-mono text-[0.65rem] tracking-[0.18em] whitespace-nowrap uppercase backdrop-blur-sm ${
                done
                  ? 'bg-white/5 text-fg-subtle'
                  : 'bg-ink/50 text-(--accent) shadow-[0_0_16px_color-mix(in_oklab,var(--accent)_35%,transparent)]'
              }`}
            >
              {done ? '✓ ' : ''}
              {outpost.label}
              {!done && <span className="ml-2 text-fg/80">+{POINTS.outpost}</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}
