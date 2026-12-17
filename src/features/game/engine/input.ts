const KEY_STEER_SPEED = 2.2 // normalised units per second
const STEER_KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, 1],
  KeyW: [0, 1],
  ArrowDown: [0, -1],
  KeyS: [0, -1],
}

export interface FlightInput {
  /** Where the player is steering, normalised to -1..1 on each axis. */
  readonly target: { x: number; y: number }
  readonly boosting: boolean
  /**
   * Turning for the planet surface, -1 (left) to 1 (right): the held arrow
   * keys if the player last used the keyboard, otherwise the pointer's
   * horizontal offset from the centre of the screen.
   */
  readonly turn: number
  setTouchBoost(active: boolean): void
  /** Applies held keys; call once per frame. */
  update(dt: number): void
  dispose(): void
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/** Ignore keys aimed at buttons, links and the dialog so the UI keeps working. */
const isInteractive = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('button, a, input, [role="dialog"]') !== null

/**
 * Steering from pointer position (mouse hover or touch drag) and WASD/arrows;
 * boosting from Space, a held mouse button, or the on-screen touch control.
 */
export function createFlightInput(surface: HTMLElement): FlightInput {
  const target = { x: 0, y: 0 }
  const held = new Set<string>()
  let keyBoost = false
  let mouseBoost = false
  let touchBoost = false
  let usingKeys = false

  const onPointerMove = (event: PointerEvent) => {
    usingKeys = false
    target.x = clamp((event.clientX / window.innerWidth) * 2 - 1)
    target.y = clamp(-((event.clientY / window.innerHeight) * 2 - 1))
  }
  const onPointerDown = (event: PointerEvent) => {
    onPointerMove(event)
    if (event.pointerType === 'mouse' && event.button === 0) mouseBoost = true
  }
  const onPointerUp = (event: PointerEvent) => {
    mouseBoost = false
    // A lifted finger means "go straight", not "keep turning".
    if (event.pointerType === 'touch') target.x = 0
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (isInteractive(event.target)) return
    if (event.code === 'Space') {
      keyBoost = true
      event.preventDefault()
    } else if (event.code in STEER_KEYS) {
      usingKeys = true
      held.add(event.code)
      event.preventDefault()
    }
  }
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.code === 'Space') keyBoost = false
    held.delete(event.code)
  }
  const onBlur = () => {
    held.clear()
    keyBoost = mouseBoost = touchBoost = false
  }

  surface.addEventListener('pointermove', onPointerMove, { passive: true })
  surface.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  return {
    target,
    get boosting() {
      return keyBoost || mouseBoost || touchBoost
    },
    get turn() {
      if (!usingKeys) return target.x
      let direction = 0
      for (const code of held) direction += STEER_KEYS[code]?.[0] ?? 0
      return Math.max(-1, Math.min(1, direction))
    },
    setTouchBoost(active) {
      touchBoost = active
    },
    update(dt) {
      for (const code of held) {
        const [dx, dy] = STEER_KEYS[code] ?? [0, 0]
        target.x = clamp(target.x + dx * KEY_STEER_SPEED * dt)
        target.y = clamp(target.y + dy * KEY_STEER_SPEED * dt)
      }
    },
    dispose() {
      surface.removeEventListener('pointermove', onPointerMove)
      surface.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    },
  }
}
