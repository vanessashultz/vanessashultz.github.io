import { useEffect, useRef, type CSSProperties, type PointerEvent } from 'react'
import { useStore } from '@/shared/lib/store'
import { profile } from '@/content'
import { BANNER_MS, POINTS, READOUT_GAP_MS } from '../config'
import { planets, type Outpost, type PlanetSpec } from '../planets'
import { actions, type GameStore } from '../store'
import { GLYPHS } from '../world/glyphPaths'

/** Every outpost's collector number, across the whole voyage. */
const COLLECTOR_NUMBER = new Map(
  planets.flatMap((p) => p.outposts).map((outpost, i) => [outpost.id, i + 1]),
)
const COLLECTION_SIZE = COLLECTOR_NUMBER.size
/** Most the card leans toward the pointer, in degrees. */
const MAX_TILT = 9

/**
 * The card an outpost hands you on a first visit: it flips into view, leans
 * toward your pointer with a foil shimmer, and waits for you to continue.
 * Flight is paused while it's open.
 */
export function OutpostCard({ store }: { store: GameStore }) {
  const readingId = useStore(store, (s) => s.readingId)
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const planet = planets[planetIndex]
  const outpost = planet?.outposts.find((o) => o.id === readingId)
  if (!outpost || !planet) return null

  return (
    <CollectibleCard
      key={outpost.id}
      store={store}
      outpost={outpost}
      planet={planet}
      // The power-on title plays, a beat of stillness, then the card.
      delay={BANNER_MS.outpost + READOUT_GAP_MS}
    />
  )
}

interface CollectibleCardProps {
  store: GameStore
  outpost: Outpost
  planet: PlanetSpec
  /** Before the card flips in, in ms. */
  delay: number
}

function CollectibleCard({ store, outpost, planet, delay }: CollectibleCardProps) {
  const tiltRef = useRef<HTMLDivElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const wasDetailsOpen = useRef(false)
  const detailsOpen = useStore(store, (s) => s.detailsId !== null)

  // A native dialog restores focus to its trigger when it closes. Return
  // should continue the voyage instead, so move focus to the continue action.
  useEffect(() => {
    if (detailsOpen) {
      wasDetailsOpen.current = true
      return
    }
    if (!wasDetailsOpen.current) return
    wasDetailsOpen.current = false
    const frame = requestAnimationFrame(() => continueRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [detailsOpen])
  const number = COLLECTOR_NUMBER.get(outpost.id) ?? 0
  const [low, mid, high] = planet.surface.colors

  // Enter continues the voyage.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.repeat || event.target instanceof HTMLButtonElement) return
      if (store.get().detailsId) return
      event.preventDefault()
      actions.continueFlight(store)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [store])

  return (
    <div
      style={
        {
          '--accent': planet.accent,
          '--sky-low': low,
          '--sky-mid': mid,
          '--sky-high': high,
          '--delay': `${delay}ms`,
        } as CSSProperties
      }
      className="absolute inset-0 z-20 grid place-items-center perspective-[1400px]"
    >
      <div className="flex flex-col items-center gap-5">
        {/* Leans toward the pointer; the foil follows it. Written straight to CSS, no re-renders. */}
        <div
          ref={tiltRef}
          onPointerMove={(event) => tilt(event, tiltRef.current)}
          onPointerLeave={() => tilt(null, tiltRef.current)}
          className="[transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] transition-transform duration-200 ease-out transform-3d"
        >
          <article
            aria-label={`${outpost.label}: ${outpost.title}`}
            className="relative aspect-[5/7] w-[min(21rem,78vw,58vh)] animate-[card-flip_1.1s_var(--ease-out-expo)_var(--delay)_both] transform-3d"
          >
            <CardFront outpost={outpost} planet={planet} number={number} />
            <CardBack />
          </article>
        </div>

        <div className="flex w-[min(21rem,78vw,58vh)] animate-[rise_0.6s_var(--ease-out-expo)_both] items-center justify-between text-sm [animation-delay:calc(var(--delay)+900ms)]">
          {outpost.details ? (
            <button
              type="button"
              onClick={() => actions.openDetails(store, outpost.id)}
              className="text-fg-subtle underline decoration-white/20 underline-offset-4 transition-colors hover:text-fg hover:decoration-(--accent)"
            >
              Read the full story
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            ref={continueRef}
            onClick={() => actions.continueFlight(store)}
            className="flex items-center gap-2.5 text-fg transition-colors hover:text-(--accent)"
          >
            Keep card &amp; continue
            <kbd className="rounded border border-(--accent) px-1.5 py-0.5 font-mono text-xs text-(--accent) pointer-coarse:hidden">
              ↵
            </kbd>
          </button>
        </div>
      </div>
    </div>
  )
}

function CardFront({
  outpost,
  planet,
  number,
}: {
  outpost: Outpost
  planet: PlanetSpec
  number: number
}) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[0.6rem] bg-(--accent) p-[1.5px] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9)] backface-hidden">
      <div className="flex h-full flex-col overflow-hidden rounded-[calc(0.6rem-1.5px)] bg-[#100d18]">
        {/* Name bar, with its point value where a card's cost would be. */}
        <header className="flex items-center justify-between gap-3 px-3.5 pt-2.5 pb-2">
          <h2 className="truncate text-[1.05rem] font-semibold tracking-tight">{outpost.label}</h2>
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-(--accent) font-mono text-[0.7rem] font-bold text-ink">
            {POINTS.outpost}
          </span>
        </header>

        {/* Card art: the outpost's glyph against its planet's sky. */}
        <div className="relative mx-2.5 aspect-[16/10] overflow-hidden rounded-md bg-[radial-gradient(120%_90%_at_30%_15%,var(--sky-high),var(--sky-mid)_45%,var(--sky-low))]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_120%,rgb(0_0_0/0.55),transparent_60%)]" />
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="absolute inset-0 m-auto size-[46%] fill-none stroke-white stroke-[1.4] drop-shadow-[0_0_14px_rgb(255_255_255/0.6)] [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path d={GLYPHS[outpost.landmark]} />
          </svg>
        </div>

        {/* Type line. */}
        <p className="mx-2.5 mt-2 flex items-center justify-between rounded-sm border-y border-white/10 px-1 py-1 font-mono text-[0.62rem] tracking-[0.14em] text-fg-muted uppercase">
          <span>Outpost · {planet.name}</span>
          <span className="text-(--accent)">{planet.designation.split('·')[0]?.trim()}</span>
        </p>

        {/* Text box: headline, the points as abilities, then flavour. */}
        <div className="mx-2.5 mt-2 flex min-h-0 flex-1 flex-col rounded-sm bg-white/[0.035] px-3 py-2.5">
          <p className="text-[0.95rem] leading-snug font-semibold text-balance">{outpost.title}</p>
          {outpost.chips ? (
            <ul className="mt-2 flex flex-wrap gap-1">
              {outpost.lines.map((line) => (
                <li
                  key={line}
                  className="rounded-sm border border-white/10 px-1.5 py-0.5 text-[0.7rem] text-fg-muted"
                >
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="mt-1.5 space-y-1">
              {outpost.lines.map((line) => (
                <li key={line} className="flex gap-2 text-[0.8rem] leading-snug text-fg-muted">
                  <span
                    aria-hidden
                    className="mt-[0.45em] size-1.5 shrink-0 rotate-45 bg-(--accent)"
                  />
                  {line}
                </li>
              ))}
            </ul>
          )}
          {outpost.meta.toLowerCase() !== outpost.label.toLowerCase() && (
            <p className="mt-auto pt-2 font-serif text-[0.85rem] leading-tight text-fg-subtle italic">
              {outpost.meta}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-between px-3.5 py-1.5 font-mono text-[0.58rem] tracking-wider text-fg-subtle">
          <span>
            {String(number).padStart(3, '0')} / {String(COLLECTION_SIZE).padStart(3, '0')}
          </span>
          <span>{profile.shortName} · voyage edition</span>
        </footer>
      </div>

      {/* Holographic foil and glare, driven by the pointer. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[0.6rem] foil" />
    </div>
  )
}

function CardBack() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 grid [transform:rotateY(180deg)] place-items-center overflow-hidden rounded-[0.6rem] border-[1.5px] border-(--accent) bg-[radial-gradient(circle_at_50%_40%,#2a1240,#0b0912_70%)] backface-hidden"
    >
      <div className="absolute inset-3 rounded-[0.35rem] border border-white/10 bg-[repeating-linear-gradient(45deg,rgb(255_255_255/0.03)_0_2px,transparent_2px_12px)]" />
      <p className="relative font-display text-4xl tracking-widest uppercase">
        {profile.shortName}
      </p>
    </div>
  )
}

/** Leans the card toward the pointer and moves its foil; `null` settles it. */
function tilt(event: PointerEvent<HTMLDivElement> | null, element: HTMLDivElement | null) {
  if (!element) return
  if (!event || event.pointerType === 'touch') {
    element.style.setProperty('--rx', '0deg')
    element.style.setProperty('--ry', '0deg')
    element.style.setProperty('--mx', '50%')
    element.style.setProperty('--my', '50%')
    return
  }
  const rect = element.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width
  const y = (event.clientY - rect.top) / rect.height
  element.style.setProperty('--rx', `${(0.5 - y) * MAX_TILT * 2}deg`)
  element.style.setProperty('--ry', `${(x - 0.5) * MAX_TILT * 2}deg`)
  element.style.setProperty('--mx', `${x * 100}%`)
  element.style.setProperty('--my', `${y * 100}%`)
}
