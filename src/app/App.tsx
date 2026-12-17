import { Suspense, useCallback, useEffect, useState } from 'react'
import { IntroScreen } from '@/features/intro/IntroScreen'
import { prefersReducedMotion, supportsWebGL2 } from '@/shared/lib/media'
import { resolveInitialMode, sectionFromHash, type Mode, type SiteSection } from './mode'
import { hasSeenVoyage, markVoyageSeen } from './storage'
import { withViewTransition } from './transition'
import { ViewErrorBoundary } from './ViewErrorBoundary'
import { GameView, loadSiteView, SiteView } from './views'

function readInitialState() {
  const hash = window.location.hash
  const mode = resolveInitialMode({
    hash,
    hasSeenVoyage: hasSeenVoyage(),
    reducedMotion: prefersReducedMotion(),
    webgl: supportsWebGL2(),
  })
  return { mode, section: sectionFromHash(hash) }
}

function prefetchWhenIdle(load: () => Promise<unknown>) {
  const run = () => void load()
  if ('requestIdleCallback' in window) {
    const id = requestIdleCallback(run, { timeout: 2000 })
    return () => cancelIdleCallback(id)
  }
  const id = setTimeout(run, 600)
  return () => clearTimeout(id)
}

export function App() {
  const [{ mode, section }, setState] = useState<{ mode: Mode; section?: SiteSection }>(
    readInitialState,
  )
  const canPlay = supportsWebGL2()

  // The site chunk is small and nearly always needed next; the game waits for intent.
  useEffect(() => (mode === 'intro' ? prefetchWhenIdle(loadSiteView) : undefined), [mode])

  // Stable callbacks: the game keys its engine lifecycle off `onExit`.
  const play = useCallback(() => withViewTransition(() => setState({ mode: 'game' })), [])
  const openSite = useCallback((target: SiteSection = 'top') => {
    markVoyageSeen()
    withViewTransition(() => setState({ mode: 'site', section: target }))
  }, [])

  return (
    // Keyed by mode so a recovered failure gets a fresh boundary for the next view.
    // A crash isn't a visit: fall back to the site without marking the voyage as seen.
    <ViewErrorBoundary
      key={mode}
      onError={() => mode !== 'site' && withViewTransition(() => setState({ mode: 'site' }))}
    >
      <Suspense fallback={<div className="fixed inset-0 aurora-fallback" />}>
        {mode === 'intro' && <IntroScreen onPlay={play} onSkip={() => openSite()} />}
        {mode === 'game' && <GameView onExit={openSite} />}
        {mode === 'site' && (
          <SiteView initialSection={section} onPlay={canPlay ? play : undefined} />
        )}
      </Suspense>
    </ViewErrorBoundary>
  )
}
