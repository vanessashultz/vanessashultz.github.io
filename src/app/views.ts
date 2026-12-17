import { lazy } from 'react'

/** Loaders are exported separately so chunks can be fetched before they are needed. */
export const loadGameView = () => import('@/features/game/GameView')
export const loadSiteView = () => import('@/features/site/SiteView')

/**
 * Fetch the game (Three.js) only on intent: hovering, focusing or touching a
 * Play control. Visitors who skip never download it.
 */
export const playIntentProps = {
  onPointerEnter: () => void loadGameView(),
  onFocus: () => void loadGameView(),
  onTouchStart: () => void loadGameView(),
}

export const GameView = lazy(loadGameView)
export const SiteView = lazy(loadSiteView)
