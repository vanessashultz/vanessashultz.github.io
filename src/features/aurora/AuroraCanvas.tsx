import { useEffect, useRef } from 'react'
import { prefersReducedMotion, supportsWebGL2 } from '@/shared/lib/media'
import { createAurora } from './createAurora'

/** The aurora is soft by nature, so rendering at half resolution is invisible and ~4x cheaper. */
const RESOLUTION_SCALE = 0.5
const MAX_DPR = 1.5
const POINTER_EASE = 0.04
const FADE_IN_MS = 1600

interface AuroraCanvasProps {
  className?: string
  /** Pin to the viewport, as a backdrop for a whole scrolling page. */
  fixed?: boolean
}

/**
 * Full-bleed WebGL aurora with a CSS-gradient fallback underneath. Rendering
 * pauses whenever the canvas is off-screen or the tab is hidden, and with
 * reduced motion it draws a single still frame.
 */
export function AuroraCanvas({ className = '', fixed = false }: AuroraCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !supportsWebGL2()) return
    const aurora = createAurora(canvas)
    if (!aurora) return

    const reducedMotion = prefersReducedMotion()
    const startedAt = performance.now()
    const timeOffset = Math.random() * 100
    const pointer: [number, number] = [0.5, 0.5]
    const target: [number, number] = [0.5, 0.5]
    let frameId = 0
    let onScreen = true

    const draw = (now: number) => {
      pointer[0] += (target[0] - pointer[0]) * POINTER_EASE
      pointer[1] += (target[1] - pointer[1]) * POINTER_EASE
      const elapsed = now - startedAt
      aurora.render({
        time: timeOffset + (reducedMotion ? 0 : elapsed / 1000),
        pointer,
        intensity: reducedMotion ? 1 : Math.min(1, elapsed / FADE_IN_MS),
      })
    }

    const tick = (now: number) => {
      draw(now)
      frameId = requestAnimationFrame(tick)
    }

    const syncPlayback = () => {
      cancelAnimationFrame(frameId)
      if (!reducedMotion && onScreen && !document.hidden) frameId = requestAnimationFrame(tick)
    }

    const resizeObserver = new ResizeObserver(([entry]) => {
      if (!entry) return
      const scale = Math.min(window.devicePixelRatio, MAX_DPR) * RESOLUTION_SCALE
      aurora.resize(entry.contentRect.width * scale, entry.contentRect.height * scale)
      if (reducedMotion) draw(startedAt + FADE_IN_MS)
    })

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false
      syncPlayback()
    })

    const onPointerMove = (event: PointerEvent) => {
      target[0] = event.clientX / window.innerWidth
      target[1] = 1 - event.clientY / window.innerHeight
    }

    resizeObserver.observe(canvas)
    intersectionObserver.observe(canvas)
    document.addEventListener('visibilitychange', syncPlayback)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    canvas.dataset.ready = 'true'

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener('visibilitychange', syncPlayback)
      window.removeEventListener('pointermove', onPointerMove)
      aurora.dispose()
    }
  }, [])

  return (
    <div
      aria-hidden
      className={`pointer-events-none inset-0 aurora-fallback ${fixed ? 'fixed' : 'absolute'} ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="size-full opacity-0 transition-opacity duration-1000 data-ready:opacity-100"
      />
    </div>
  )
}
