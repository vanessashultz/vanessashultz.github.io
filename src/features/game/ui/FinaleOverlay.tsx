import type { SiteSection } from '@/app/mode'
import { profile } from '@/content'
import { useStore } from '@/shared/lib/store'
import { MailIcon } from '@/shared/ui/icons'
import { planets, totalOutposts } from '../planets'
import type { GameStore } from '../store'

interface FinaleOverlayProps {
  store: GameStore
  onExit: (section?: SiteSection) => void
  onReplay: () => void
}

const numberFormat = new Intl.NumberFormat('en-US')

/** Appears beneath the name constellation once it has formed: the run's stats and what's next. */
export function FinaleOverlay({ store, onExit, onReplay }: FinaleOverlayProps) {
  const nameFormed = useStore(store, (s) => s.nameFormed)
  const score = useStore(store, (s) => s.score)
  const scanned = useStore(store, (s) => s.scanned.length)
  const motesCollected = useStore(store, (s) => s.motesCollected)
  const motesTotal = useStore(store, (s) => s.motesTotal)
  const goldenCaught = useStore(store, (s) => s.goldenCaught)
  const previousBest = useStore(store, (s) => s.previousBest)

  if (!nameFormed || previousBest === null) return null
  const isRecord = score > previousBest

  const stats = [
    ['Score', numberFormat.format(score)],
    ['Planets', String(planets.length)],
    ['Outposts scanned', `${scanned} / ${totalOutposts}`],
    ['Stardust', `${motesCollected} / ${motesTotal}`],
    // One golden orb in each warp between planets.
    ['Golden orbs', `${goldenCaught} / ${planets.length}`],
  ] as const

  return (
    <section
      aria-labelledby="finale-title"
      className="absolute inset-x-0 top-[60%] z-20 flex animate-rise flex-col items-center gap-6 px-6 text-center"
    >
      <div>
        <h2 id="finale-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          That&apos;s my story, so far.
        </h2>
        <p className="mt-2 text-sm text-fg-muted">
          {isRecord ? 'New personal best ✦' : `Your best: ${numberFormat.format(previousBest)}`}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="font-mono text-[0.6rem] tracking-[0.2em] text-fg-subtle uppercase">
              {label}
            </dt>
            <dd className="font-mono text-lg tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          autoFocus
          onClick={() => onExit('top')}
          className="rounded-full bg-fg px-6 py-3 text-sm font-medium text-ink transition-transform duration-300 hover:scale-[1.03]"
        >
          Explore the portfolio
        </button>
        <button
          type="button"
          onClick={onReplay}
          className="rounded-full px-6 py-3 text-sm font-medium glass transition-colors hover:bg-white/10"
        >
          Fly again
        </button>
        <a
          href={`mailto:${profile.email}`}
          className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium glass transition-colors hover:bg-white/10"
        >
          <MailIcon /> Say hello
        </a>
      </div>
    </section>
  )
}
