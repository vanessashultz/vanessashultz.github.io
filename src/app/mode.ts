export type Mode = 'intro' | 'game' | 'site'

export const SITE_SECTIONS = ['top', 'about', 'work', 'leadership', 'contact'] as const
export type SiteSection = (typeof SITE_SECTIONS)[number]

export interface Environment {
  hash: string
  hasSeenVoyage: boolean
  reducedMotion: boolean
  webgl: boolean
}

export function sectionFromHash(hash: string): SiteSection | undefined {
  const id = hash.replace(/^#/, '')
  if (id === 'site') return 'top'
  return SITE_SECTIONS.find((section) => section === id)
}

/**
 * Where a visit starts. The voyage is the front door for first-time visitors
 * who can run it; deep links, returning visitors and anyone who prefers
 * reduced motion land straight on the portfolio.
 */
export function resolveInitialMode({
  hash,
  hasSeenVoyage,
  reducedMotion,
  webgl,
}: Environment): Mode {
  if (sectionFromHash(hash)) return 'site'
  if (!webgl || reducedMotion || hasSeenVoyage) return 'site'
  return 'intro'
}
