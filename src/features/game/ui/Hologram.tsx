import type { CSSProperties } from 'react'
import { useStore } from '@/shared/lib/store'
import { planets } from '../planets'
import { actions, type GameStore } from '../store'
import type { AnchorRegistry } from './anchors'

/**
 * What an outpost projects while you're docked: a headline, then each point
 * powering up as its own hologram. Pinned above the outpost
 * by the engine; real DOM, so it's readable and accessible.
 */
export function Hologram({ store, anchors }: { store: GameStore; anchors: AnchorRegistry }) {
  const dockedId = useStore(store, (s) => s.dockedId)
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const planet = planets[planetIndex]
  const outpost = planet?.outposts.find((o) => o.id === dockedId)

  return (
    <div
      ref={anchors.ref('hologram')}
      data-visible="false"
      className="pointer-events-none absolute top-0 left-0 z-10 transition-opacity duration-300 data-[visible=false]:opacity-0"
    >
      {outpost && planet && (
        <section
          key={outpost.id}
          aria-live="polite"
          style={{ '--holo': planet.accent } as CSSProperties}
          className="flex w-[min(22rem,80vw)] -translate-x-1/2 -translate-y-full flex-col items-center gap-1.5 pb-4"
        >
          <header className="animate-[holo_0.8s_ease-out_both] rounded-xl px-4 py-3 text-center holo">
            <h2 className="text-lg leading-snug font-semibold text-balance">{outpost.title}</h2>
            <p className="mt-1 text-xs text-fg-muted">{outpost.meta}</p>
          </header>
          <ul
            className={
              outpost.chips
                ? 'flex flex-wrap justify-center gap-1.5'
                : 'flex w-full flex-col gap-1.5'
            }
          >
            {outpost.lines.map((line, i) => (
              <li
                key={line}
                style={{ animationDelay: `${250 + i * (outpost.chips ? 80 : 150)}ms` }}
                className={`animate-[holo_0.7s_ease-out_both] holo ${
                  outpost.chips
                    ? 'rounded-md px-2.5 py-1 text-sm'
                    : 'rounded-lg px-3 py-2 text-center text-sm'
                }`}
              >
                {line}
              </li>
            ))}
          </ul>
          {outpost.details && (
            <button
              type="button"
              onClick={() => actions.openDetails(store, outpost.id)}
              style={{ animationDelay: `${400 + outpost.lines.length * 150}ms` }}
              className="pointer-events-auto mt-1 animate-[holo_0.7s_ease-out_both] rounded-full px-4 py-1.5 font-mono text-[0.65rem] tracking-[0.2em] holo uppercase hover:brightness-125"
            >
              Full details
            </button>
          )}
        </section>
      )}
    </div>
  )
}
