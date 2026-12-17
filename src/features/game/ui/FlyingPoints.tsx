import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '@/shared/lib/media'
import { POINTS_FLY } from '../config'

/**
 * The "+100" under an outpost's title. After a beat it lifts off and flies
 * into the score counter, which counts up as it lands (see `useBankedScore`).
 */
export function FlyingPoints({ points, surveyed }: { points: number; surveyed: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const element = ref.current
      // The HUD marks the score with `data-score`.
      const target = document.querySelector('[data-score]')
      if (!element || !target) return
      if (prefersReducedMotion()) {
        element.style.opacity = '0'
        return
      }
      const from = element.getBoundingClientRect()
      const to = target.getBoundingClientRect()
      const dx = to.left + to.width / 2 - (from.left + from.width / 2)
      const dy = to.top + to.height / 2 - (from.top + from.height / 2)
      element.animate(
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          {
            transform: `translate(${dx * 0.35}px, ${dy * 0.2}px) scale(1.15)`,
            opacity: 1,
            offset: 0.25,
          },
          { transform: `translate(${dx}px, ${dy}px) scale(0.55)`, opacity: 0.9, offset: 0.92 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0 },
        ],
        { duration: POINTS_FLY.flight, easing: 'cubic-bezier(0.55, 0, 0.35, 1)', fill: 'forwards' },
      )
    }, POINTS_FLY.delay)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <p className="mt-3 font-mono text-2xl tabular-nums sm:text-3xl">
      <span
        ref={ref}
        className="inline-block animate-[bump_0.7s_var(--ease-out-expo)_0.25s_both] text-gradient font-semibold"
      >
        +{points}
      </span>
      {surveyed && <span className="ml-2 text-sm text-fg-muted">survey bonus</span>}
    </p>
  )
}
