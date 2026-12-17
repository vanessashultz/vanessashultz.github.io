import { useRef } from 'react'
import type { SiteSection } from '@/app/mode'
import { AuroraCanvas } from '@/features/aurora/AuroraCanvas'
import { gsap, useGSAP } from '@/shared/lib/gsap'
import { Nav } from './components/Nav'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Hero } from './sections/Hero'
import { Leadership } from './sections/Leadership'
import { Work } from './sections/Work'
import { useRevealAnimations } from './useRevealAnimations'
import { useSmoothScroll } from './useSmoothScroll'

interface SiteViewProps {
  initialSection?: SiteSection
  /** Present only when the voyage can run on this device. */
  onPlay?: () => void
}

export default function SiteView({ initialSection, onPlay }: SiteViewProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  useRevealAnimations(rootRef)
  useSmoothScroll(initialSection === 'top' ? undefined : initialSection)

  // The aurora stays behind the whole page so the glass always has light to bend;
  // past the hero it settles down so long passages of text stay easy to read.
  useGSAP(
    () => {
      gsap.fromTo(
        '[data-aurora-scrim]',
        { opacity: 0 },
        {
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true },
        },
      )
    },
    { scope: rootRef },
  )

  return (
    <div ref={rootRef} className="relative isolate">
      <AuroraCanvas fixed className="-z-10" />
      <div
        aria-hidden
        data-aurora-scrim
        className="pointer-events-none fixed inset-0 -z-10 bg-ink"
      />
      <Nav onPlay={onPlay} />
      <main>
        <Hero />
        <About />
        <Work />
        <Leadership />
      </main>
      <Contact onPlay={onPlay} />
    </div>
  )
}
