import { prefersReducedMotion } from '@/shared/lib/media'
import type { AnchorSink, Burst } from '../world/createVoyage'

export interface AnchorRegistry {
  /** Handed to the engine, which calls it every frame. */
  sink: AnchorSink
  /** A ref callback that pins an element to the anchor `id`. */
  ref(id: string): (element: HTMLElement | null) => void
  /** A ref callback for the compass needle. */
  compassRef(element: HTMLElement | null): void
  /** A ref callback for the layer catch bursts are drawn into. */
  burstLayerRef(element: HTMLElement | null): void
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
  let burstLayer: HTMLElement | null = null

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
      burst(x, y, burst) {
        if (burstLayer) drawBurst(burstLayer, x, y, burst)
      },
    },
    ref: (id) => (element) => {
      if (element) elements.set(id, element)
      else elements.delete(id)
    },
    compassRef(element) {
      compass = element
    },
    burstLayerRef(element) {
      burstLayer = element
    },
  }
}

/**
 * A catch, drawn where it happened: a ring in the orb's colour and its points
 * rising off the ship. A new combo level gets a bigger callout. Each piece
 * removes itself when its animation ends.
 */
function drawBurst(layer: HTMLElement, x: number, y: number, { label, color, levelUp }: Burst) {
  const still = prefersReducedMotion()
  const place = (element: HTMLElement) => {
    element.style.left = `${x}px`
    element.style.top = `${y}px`
    element.style.setProperty('--burst', color)
    layer.append(element)
    return element
  }

  if (!still) {
    const ring = place(document.createElement('span'))
    ring.className =
      'absolute size-16 -translate-1/2 rounded-full border-2 border-(--burst) shadow-[0_0_18px_var(--burst),inset_0_0_12px_var(--burst)]'
    ring
      .animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 1 },
          { transform: 'translate(-50%, -50%) scale(1.6)', opacity: 0 },
        ],
        { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
      )
      .finished.then(
        () => ring.remove(),
        () => ring.remove(),
      )
  }

  const text = place(document.createElement('span'))
  text.className =
    'absolute -translate-x-1/2 font-mono text-lg font-bold whitespace-nowrap text-(--burst) [text-shadow:0_0_10px_rgb(0_0_0/0.9),0_0_2px_rgb(0_0_0)]'
  text.textContent = label
  const rise = still ? 0 : 56
  text
    .animate(
      [
        { transform: 'translate(-50%, -20px) scale(0.6)', opacity: 0 },
        { transform: 'translate(-50%, -34px) scale(1.15)', opacity: 1, offset: 0.18 },
        { transform: `translate(-50%, ${-34 - rise * 0.6}px) scale(1)`, opacity: 1, offset: 0.65 },
        { transform: `translate(-50%, ${-34 - rise}px) scale(0.95)`, opacity: 0 },
      ],
      { duration: 900, easing: 'ease-out' },
    )
    .finished.then(
      () => text.remove(),
      () => text.remove(),
    )

  if (levelUp) {
    const callout = place(document.createElement('span'))
    callout.className =
      'absolute -translate-x-1/2 font-display text-4xl tracking-wider whitespace-nowrap text-gradient [filter:drop-shadow(0_0_12px_var(--burst))]'
    callout.textContent = levelUp
    callout
      .animate(
        [
          { transform: 'translate(-50%, -90px) scale(0.5)', opacity: 0 },
          { transform: 'translate(-50%, -110px) scale(1.2)', opacity: 1, offset: 0.2 },
          { transform: 'translate(-50%, -115px) scale(1)', opacity: 1, offset: 0.75 },
          { transform: 'translate(-50%, -130px) scale(1)', opacity: 0 },
        ],
        { duration: 1300, easing: 'ease-out' },
      )
      .finished.then(
        () => callout.remove(),
        () => callout.remove(),
      )
  }
}
