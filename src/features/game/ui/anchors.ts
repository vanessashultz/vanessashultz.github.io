import type { AnchorSink } from '../world/createVoyage'

export interface AnchorRegistry {
  /** Handed to the engine, which calls it every frame. */
  sink: AnchorSink
  /** A ref callback that pins an element to the anchor `id`. */
  ref(id: string): (element: HTMLElement | null) => void
  /** A ref callback for the compass needle. */
  compassRef(element: HTMLElement | null): void
}

const setVisible = (element: HTMLElement, visible: boolean) => {
  const value = String(visible)
  if (element.dataset.visible !== value) element.dataset.visible = value
}

/**
 * Connects the engine's per-frame screen positions to DOM elements without
 * React re-renders: the engine writes transforms, React only mounts elements.
 */
export function createAnchorRegistry(): AnchorRegistry {
  const elements = new Map<string, HTMLElement>()
  let compass: HTMLElement | null = null

  return {
    sink: {
      place(id, x, y, visible) {
        const element = elements.get(id)
        if (!element) return
        if (visible) element.style.transform = `translate3d(${x}px, ${y}px, 0)`
        setVisible(element, visible)
      },
      compass(angle) {
        if (!compass) return
        if (angle !== null) compass.style.setProperty('--bearing', `${-angle}rad`)
        setVisible(compass, angle !== null)
      },
    },
    ref: (id) => (element) => {
      if (element) elements.set(id, element)
      else elements.delete(id)
    },
    compassRef(element) {
      compass = element
    },
  }
}
