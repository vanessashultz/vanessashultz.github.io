export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

let webgl2Support: boolean | undefined

/** Probes once and caches; the probe context is released immediately. */
export function supportsWebGL2(): boolean {
  if (webgl2Support !== undefined) return webgl2Support
  const gl = document.createElement('canvas').getContext('webgl2')
  webgl2Support = gl !== null
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return webgl2Support
}

export function isCoarsePointer(): boolean {
  return window.matchMedia('(pointer: coarse)').matches
}
