import type { ReactNode } from 'react'
import { useStore } from '@/shared/lib/store'
import { POINTS } from '../config'
import type { GameStore } from '../store'

/** Catches in the first warp before the flying guide steps aside. */
const LEARNED_AFTER = 3

interface Step {
  icon: ReactNode
  /** What to do, for mouse and keyboard. */
  title: ReactNode
  /** The same for touch screens, when it differs. */
  touchTitle?: string
  detail: string
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid min-w-6 place-items-center rounded-md border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-[0.7rem] leading-none text-fg shadow-[0_2px_0_rgba(255,255,255,0.15)]">
      {children}
    </kbd>
  )
}

const MouseIcon = (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="6" y="3" width="12" height="18" rx="6" />
    <path d="M12 7v3" strokeLinecap="round" />
  </svg>
)

const CrystalIcon = (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M12 2l6 10-6 10-6-10z" strokeLinejoin="round" />
    <path d="M6 12h12" />
  </svg>
)

const BoostIcon = (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M6 6l6 6-6 6M12 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const ArrowIcon = (
  <svg viewBox="0 0 24 24" className="size-6" fill="currentColor">
    <path d="M12 3l7 14H5z" />
  </svg>
)

const RingIcon = (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6">
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3" fill="currentColor" />
  </svg>
)

const steerKeys = (
  <span className="ml-1.5 inline-flex gap-1 align-middle pointer-coarse:hidden">
    <Key>←</Key>
    <Key>→</Key>
  </span>
)

const FLYING: Step[] = [
  {
    icon: MouseIcon,
    title: <>Move your mouse to steer</>,
    touchTitle: 'Drag to steer',
    detail: 'The ship follows your pointer',
  },
  {
    icon: CrystalIcon,
    title: <>Fly into the crystals</>,
    detail: `+${POINTS.mote} each · catch them in a row for a combo`,
  },
  {
    icon: BoostIcon,
    title: (
      <>
        Hold <Key>Space</Key> to boost
      </>
    ),
    touchTitle: 'Hold Boost to speed up',
    detail: 'Or hold the mouse button',
  },
]

const SURFACE: Step[] = [
  {
    icon: MouseIcon,
    title: <>Steer left and right{steerKeys}</>,
    touchTitle: 'Drag left and right',
    detail: 'The ship keeps flying forward',
  },
  {
    icon: ArrowIcon,
    title: <>Follow the arrow</>,
    detail: 'It points to the next outpost',
  },
  {
    icon: RingIcon,
    title: <>Fly through the glowing ring</>,
    detail: `Unlocks a story card · +${POINTS.outpost}`,
  },
]

/**
 * A clear "how to play" panel on the first planet: how to fly during the
 * first warp, then how to find an outpost on the first surface. Each steps
 * aside once the player has shown they've got it.
 */
export function ControlsGuide({ store }: { store: GameStore }) {
  const phase = useStore(store, (s) => s.phase)
  const planetIndex = useStore(store, (s) => s.planetIndex)
  const motes = useStore(store, (s) => s.motesCollected)
  const golden = useStore(store, (s) => s.golden)
  const scanned = useStore(store, (s) => s.scanned.length)
  const reading = useStore(store, (s) => s.readingId !== null || s.dockedId !== null)
  if (planetIndex !== 0 || reading) return null

  const steps =
    phase === 'warp' && motes < LEARNED_AFTER && golden === 'waiting'
      ? FLYING
      : phase === 'surface' && scanned === 0
        ? SURFACE
        : null
  if (!steps) return null

  return (
    <section
      key={phase}
      aria-label="How to play"
      className="pointer-events-none absolute inset-x-4 top-28 z-10 mx-auto max-w-3xl animate-rise rounded-2xl p-4 glass sm:top-24"
    >
      <p className="mb-3 text-center font-mono text-[0.65rem] tracking-[0.3em] text-teal uppercase">
        {phase === 'warp' ? 'How to fly' : 'Find the outposts'}
      </p>
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-teal/40 bg-teal/10 text-teal shadow-[0_0_18px_rgba(22,186,197,0.35)]">
              {step.icon}
            </span>
            <span className="min-w-0">
              <span
                className={`block text-sm font-semibold text-fg ${step.touchTitle ? 'pointer-coarse:hidden' : ''}`}
              >
                {step.title}
              </span>
              {step.touchTitle && (
                <span className="hidden text-sm font-semibold text-fg pointer-coarse:block">
                  {step.touchTitle}
                </span>
              )}
              <span className="mt-0.5 block text-xs text-fg-muted">{step.detail}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
