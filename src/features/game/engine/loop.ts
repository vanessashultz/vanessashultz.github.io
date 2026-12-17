const MAX_DELTA = 1 / 20 // clamp long frames so a hitch never teleports the ship

export interface Loop {
  start(): void
  dispose(): void
}

/**
 * requestAnimationFrame loop with a clamped delta that pauses while the tab is
 * hidden, so a backgrounded voyage costs nothing.
 */
export function createLoop(frame: (dt: number, time: number, frameMs: number) => void): Loop {
  let id = 0
  let last = 0
  let elapsed = 0
  let running = false

  const tick = (now: number) => {
    const frameMs = last ? now - last : 16.7
    last = now
    const dt = Math.min(frameMs / 1000, MAX_DELTA)
    elapsed += dt
    frame(dt, elapsed, frameMs)
    id = requestAnimationFrame(tick)
  }

  const resume = () => {
    if (!running || document.hidden) return
    last = 0
    cancelAnimationFrame(id)
    id = requestAnimationFrame(tick)
  }

  const onVisibility = () => (document.hidden ? cancelAnimationFrame(id) : resume())

  return {
    start() {
      running = true
      document.addEventListener('visibilitychange', onVisibility)
      resume()
    },
    dispose() {
      running = false
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
