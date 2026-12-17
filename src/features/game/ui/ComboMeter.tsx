import { useStore } from '@/shared/lib/store'
import { COMBO, comboMultiplier, POINTS } from '../config'
import type { GameStore } from '../store'

/**
 * Under the score: the combo multiplier and pips filling toward the next one.
 * Hidden until a streak gets going.
 */
export function ComboMeter({ store }: { store: GameStore }) {
  const streak = useStore(store, (s) => s.streak)
  if (streak === 0) return null

  const multiplier = comboMultiplier(streak)
  const maxed = multiplier === COMBO.max
  const filled = maxed ? COMBO.step : streak % COMBO.step

  return (
    <div
      aria-label={`Combo times ${multiplier}, ${POINTS.mote * multiplier} points per orb`}
      className="pointer-events-none absolute top-[6.5rem] right-6 z-10 flex animate-rise items-center gap-2 sm:top-14 sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
    >
      <span
        key={multiplier}
        className={`font-mono text-sm font-semibold tabular-nums ${
          multiplier > 1
            ? 'animate-[bump_0.6s_var(--ease-out-expo)_both] text-gradient'
            : 'text-fg-subtle'
        }`}
      >
        ×{multiplier}
      </span>
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: COMBO.step }, (_, i) => (
          <span
            key={i}
            className={`h-1 w-3 rounded-full transition-colors duration-200 ${
              i < filled ? (maxed ? 'bg-amber-300' : 'bg-fg') : 'bg-white/15'
            }`}
          />
        ))}
      </span>
      {maxed && (
        <span className="font-mono text-[0.6rem] tracking-widest text-amber-300 uppercase">
          max
        </span>
      )}
    </div>
  )
}
