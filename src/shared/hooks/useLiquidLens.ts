import { useEffect, useId, useRef } from 'react'
import { paintLensMap } from '@/shared/lib/liquidLens'

const SVG_NS = 'http://www.w3.org/2000/svg'

/**
 * Only Chromium renders SVG filters inside `backdrop-filter`; Safari parses
 * `url(...)` there but then drops the whole backdrop, so feature detection
 * cannot be trusted. Everyone else keeps the plain frosted `glass`.
 */
const canRefract = () =>
  typeof navigator !== 'undefined' &&
  'userAgentData' in navigator &&
  !window.matchMedia('(prefers-reduced-transparency: reduce)').matches

let defs: SVGDefsElement | undefined
function filterDefs() {
  if (!defs) {
    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
    defs = document.createElementNS(SVG_NS, 'defs')
    svg.append(defs)
    document.body.append(svg)
  }
  return defs
}

interface LiquidLensOptions {
  /** How far in from the edge the glass curves, in px. */
  bezel?: number
  /** Strength of the bend, in px of backdrop shift at the very rim. */
  depth?: number
}

/**
 * Real refraction for a `glass` element: builds an SVG displacement filter shaped
 * to the element (rebuilt when it resizes) and hands it to the `glass` utility
 * through `--glass-lens`. A no-op where it cannot run.
 */
export function useLiquidLens<T extends HTMLElement>({
  bezel = 14,
  depth = 36,
}: LiquidLensOptions = {}) {
  const ref = useRef<T>(null)
  const id = `lens-${useId().replace(/:/g, '')}`

  useEffect(() => {
    const element = ref.current
    if (!element || !canRefract()) return

    const filter = document.createElementNS(SVG_NS, 'filter')
    filter.id = id
    for (const [name, value] of Object.entries({
      x: '0',
      y: '0',
      width: '100%',
      height: '100%',
      // Keeps the map's 128 = "no shift" exact instead of gamma-shifting it.
      'color-interpolation-filters': 'sRGB',
    }))
      filter.setAttribute(name, value)

    const map = document.createElementNS(SVG_NS, 'feImage')
    map.setAttribute('preserveAspectRatio', 'none')
    map.setAttribute('result', 'map')
    const displace = document.createElementNS(SVG_NS, 'feDisplacementMap')
    displace.setAttribute('in', 'SourceGraphic')
    displace.setAttribute('in2', 'map')
    displace.setAttribute('scale', String(depth))
    displace.setAttribute('xChannelSelector', 'R')
    displace.setAttribute('yChannelSelector', 'G')
    filter.append(map, displace)
    filterDefs().append(filter)

    const canvas = document.createElement('canvas')
    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = element
      if (!width || !height) return
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0
      paintLensMap(canvas, { width, height, radius, bezel })
      map.setAttribute('width', String(width))
      map.setAttribute('height', String(height))
      map.setAttribute('href', canvas.toDataURL())
      element.style.setProperty('--glass-lens', `url(#${id})`)
    })
    observer.observe(element)

    return () => {
      observer.disconnect()
      filter.remove()
      element.style.removeProperty('--glass-lens')
    }
  }, [id, bezel, depth])

  return ref
}
