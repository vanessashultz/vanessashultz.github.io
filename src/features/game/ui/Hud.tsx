import type { CSSProperties } from 'react'
import { useStore } from '@/shared/lib/store'
import { planets } from '../planets'
import { isSurveyed, type GameStore } from '../store'
import type { AnchorRegistry } from './anchors'
import { ComboMeter } from './ComboMeter'
import { GoldenCallout } from './GoldenCallout'
import { useBankedScore } from './useBankedScore'

const numberFormat = new Intl.NumberFormat('en-US')

function Score({ store }: { store: GameStore }) {
  const { value, landed } = useBankedScore(store)
  const motes = useStore(store, (s) => s.motesCollected)
  const golden = useStore(store, (s) => s.goldenCaught)
  // Re-keyed whenever points land (an outpost's arrive, an orb) so it bumps.
  const bump = landed * 100_000 + golden * 1000 + motes

  return (
    <p
      key={bump}
      data-score
      className={`pointer-events-none absolute top-16 right-6 z-10 font-mono text-2xl tracking-tight tabular-nums sm:top-5 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 ${
        bump ? 'animate-[bump_0.7s_var(--ease-out-expo)_both]' : ''
      }`}
      aria-label={`Score ${value}`}
    >
      {numberFormat.format(value)}
    </p>
  )
}

function Hint({ store }: { store: GameStore }) {
  const phase = useStore(store, (s) => s.phase)
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const scannedCount = useStore(store, (s) => s.scanned.length)
  if (planetIndex !== 0) return null

  const copy =
    phase === 'warp'
      ? 'Steer into the stardust · catch them in a row for a combo · '
      : phase === 'surface' && scannedCount === 0
        ? 'Steer left and right · grab the stardust on the way · fly into a glowing ring to bring its outpost online for +100 · '
        : null
  if (!copy) return null

  return (
    <p className="pointer-events-none animate-rise rounded-full bg-ink/60 px-4 py-2 text-center text-sm text-fg-muted">
      {copy}
      <span className="pointer-coarse:hidden">hold click or space to boost</span>
      <span className="hidden pointer-coarse:inline">hold Boost to speed up</span>
    </p>
  )
}

/** Score, pop-ups, where you are, the compass to the next outpost, and launch. */
export function Hud({
  store,
  anchors,
  onLaunch,
}: {
  store: GameStore
  anchors: AnchorRegistry
  onLaunch: () => void
}) {
  const phase = useStore(store, (s) => s.phase)
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const scanned = useStore(store, (s) => s.scanned)
  const reading = useStore(store, (s) => s.readingId !== null || s.detailsId !== null)

  if (phase === 'finale') return null
  const planet = planets[planetIndex]
  const outpostIds = planet?.outposts.map((o) => o.id) ?? []
  const found = outpostIds.filter((id) => scanned.includes(id)).length
  const surveyed = planet !== undefined && isSurveyed(scanned, outpostIds)
  const onSurface = phase === 'surface'

  return (
    <>
      <Score store={store} />
      <ComboMeter store={store} />
      <GoldenCallout store={store} />

      {phase === 'launch' && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 animate-[warp-flash_1.9s_ease-in_both] bg-[radial-gradient(circle,#fff_0%,#ffd6ec_30%,#b84dff55_60%,transparent_80%)]"
        />
      )}

      <div
        ref={anchors.compassRef}
        data-visible="false"
        aria-hidden
        className="pointer-events-none absolute bottom-36 left-1/2 z-10 -translate-x-1/2 transition-opacity duration-300 data-[visible=false]:opacity-0"
      >
        <div
          style={{ '--accent': planet?.accent ?? '#fff' } as CSSProperties}
          className="grid size-12 rotate-(--bearing) place-items-center rounded-full border border-white/10 bg-ink/40 backdrop-blur-sm transition-transform duration-150"
        >
          <span className="block size-0 -translate-y-2 border-x-[7px] border-b-[14px] border-x-transparent border-b-(--accent) drop-shadow-[0_0_6px_var(--accent)]" />
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-6 z-10 flex flex-col items-center gap-3 px-4">
        <Hint store={store} />

        {onSurface && !reading && (
          <button
            type="button"
            onClick={onLaunch}
            style={{ '--accent': planet?.accent ?? '#fff' } as CSSProperties}
            className={
              surveyed
                ? 'animate-rise rounded-full bg-fg px-6 py-3 text-sm font-medium text-ink shadow-[0_0_30px_var(--accent)] transition-transform hover:scale-[1.03]'
                : 'rounded-full px-4 py-1.5 font-mono text-[0.65rem] tracking-[0.2em] text-fg-subtle uppercase transition-colors hover:text-fg'
            }
          >
            {surveyed
              ? planetIndex === planets.length - 1
                ? 'Planet surveyed · Fly home ⏎'
                : 'Planet surveyed · Launch ⏎'
              : 'Launch early →'}
          </button>
        )}

        {planet && (
          <p
            className="font-mono text-[0.65rem] tracking-[0.25em] text-fg-subtle uppercase"
            aria-live="polite"
          >
            {planet.name}
            {phase === 'surface' && ` · ${found} / ${outpostIds.length} outposts`}
          </p>
        )}
        <ol className="flex items-center gap-2" aria-label="Planets">
          {planets.map((p, i) => (
            <li
              key={p.id}
              title={p.name}
              style={{ '--dot': p.accent } as CSSProperties}
              className={`size-2.5 rounded-full border border-(--dot) transition-all duration-500 ${
                i < planetIndex
                  ? 'bg-(--dot) shadow-[0_0_10px_var(--dot)]'
                  : i === planetIndex
                    ? 'animate-pulse bg-(--dot)/40'
                    : 'opacity-40'
              }`}
            >
              <span className="sr-only">
                {p.name}
                {i < planetIndex ? ', visited' : i === planetIndex ? ', current' : ''}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}
