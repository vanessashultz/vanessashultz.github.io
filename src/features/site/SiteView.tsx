import { useRef } from 'react'
import type { SiteSection } from '@/app/mode'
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

  return (
    <div ref={rootRef}>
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
