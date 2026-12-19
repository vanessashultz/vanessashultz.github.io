import { useEffect, useRef, useState } from 'react'
import type { SiteSection } from '@/app/mode'
import { profile } from '@/content'
import { AuroraCanvas } from '@/features/aurora/AuroraCanvas'
import { ArrowUpRightIcon } from '@/shared/ui/icons'
import { planets } from './planets'
import { createGameStore, isSurveyed } from './store'
import { createAnchorRegistry } from './ui/anchors'
import { ArrivalTitle } from './ui/ArrivalTitle'
import { DetailsDialog } from './ui/DetailsDialog'
import { FinaleOverlay } from './ui/FinaleOverlay'
import { OutpostCard } from './ui/OutpostCard'
import { IgnitionBanner } from './ui/IgnitionBanner'
import { Hud } from './ui/Hud'
import { OutpostTags } from './ui/OutpostTags'
import { TouchBoost } from './ui/TouchBoost'
import { createVoyage, STARDUST_TOTAL, type Voyage } from './world/createVoyage'

interface GameViewProps {
  onExit: (section?: SiteSection) => void
}

/** One run of the voyage: its own store, scene and overlays. */
function VoyageRun({ onExit, onReplay }: GameViewProps & { onReplay: () => void }) {
  const [store] = useState(() => createGameStore(STARDUST_TOTAL))
  const [anchors] = useState(createAnchorRegistry)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const voyageRef = useRef<Voyage | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      voyageRef.current = createVoyage({ canvas, store, anchors: anchors.sink })
    } catch (error) {
      // The voyage is optional: if the GPU refuses, the portfolio still works.
      console.error(error)
      onExit('top')
      return
    }
    return () => {
      voyageRef.current?.dispose()
      voyageRef.current = null
    }
  }, [store, anchors, onExit])

  // Enter lands on arrival and launches once a planet is surveyed.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.target instanceof HTMLButtonElement) return
      // Already used: the Enter that closes a card mustn't also launch.
      if (event.defaultPrevented) return
      const { phase, planetIndex, scanned, detailsId, readingId } = store.get()
      // An open card handles its own Enter.
      if (detailsId || readingId) return
      if (phase === 'arrival') voyageRef.current?.land()
      const planet = planets[planetIndex]
      if (
        phase === 'surface' &&
        planet &&
        isSurveyed(
          scanned,
          planet.outposts.map((o) => o.id),
        )
      ) {
        voyageRef.current?.launch()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [store])

  return (
    <>
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full touch-none" />
      <OutpostTags store={store} anchors={anchors} />
      {/* Catch bursts: drawn by the engine, straight into this layer. */}
      <div
        ref={anchors.burstLayerRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      />
      <ArrivalTitle store={store} onLand={() => voyageRef.current?.land()} />
      <OutpostCard store={store} />
      <IgnitionBanner store={store} />
      <Hud store={store} anchors={anchors} onLaunch={() => voyageRef.current?.launch()} />
      <DetailsDialog store={store} />
      <FinaleOverlay store={store} onExit={onExit} onReplay={onReplay} />
      <TouchBoost onBoost={(active) => voyageRef.current?.input.setTouchBoost(active)} />
    </>
  )
}

export default function GameView({ onExit }: GameViewProps) {
  const [run, setRun] = useState(0)

  return (
    <main className="fixed inset-0 overflow-hidden bg-ink select-none">
      <h1 className="sr-only">{profile.name}: an interactive voyage across five planets</h1>
      <button
        type="button"
        onClick={() => onExit('top')}
        className="group absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm text-fg-muted transition-colors hover:bg-white/5 hover:text-fg"
      >
        Skip to portfolio
        <ArrowUpRightIcon className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
      <p className="absolute top-5 left-6 z-30 font-display text-xl tracking-wider uppercase">
        {profile.shortName}
      </p>

      <AuroraCanvas className="opacity-40" />
      {/* Keyed by run so "Fly again" gets a fresh store and scene. */}
      <VoyageRun key={run} onExit={onExit} onReplay={() => setRun((r) => r + 1)} />
    </main>
  )
}
