import { flushSync } from 'react-dom'
import { prefersReducedMotion } from '@/shared/lib/media'

/** Cross-fades a React state change with the View Transitions API where available. */
export function withViewTransition(update: () => void): void {
  if (!('startViewTransition' in document) || prefersReducedMotion()) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
