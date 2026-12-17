import { useCallback, type PointerEvent } from 'react'

/**
 * Drives the `pointer-glow` utility by writing CSS variables directly to the
 * element: no React state, so moving the mouse never re-renders.
 */
export function usePointerGlow<T extends HTMLElement>() {
  const onPointerMove = useCallback((event: PointerEvent<T>) => {
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--glow-x', `${event.clientX - rect.left}px`)
    el.style.setProperty('--glow-y', `${event.clientY - rect.top}px`)
  }, [])

  const onPointerEnter = useCallback((event: PointerEvent<T>) => {
    event.currentTarget.style.setProperty('--glow-opacity', '1')
  }, [])

  const onPointerLeave = useCallback((event: PointerEvent<T>) => {
    event.currentTarget.style.setProperty('--glow-opacity', '0')
  }, [])

  return { onPointerMove, onPointerEnter, onPointerLeave }
}
