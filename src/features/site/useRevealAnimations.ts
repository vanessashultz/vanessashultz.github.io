import type { RefObject } from 'react'
import { gsap, ScrollTrigger, SplitText, useGSAP } from '@/shared/lib/gsap'

export const MOTION_OK = '(prefers-reduced-motion: no-preference)'

/**
 * Site-wide, attribute-driven entrances so sections stay declarative:
 * - `data-reveal`: fades up as it enters, batched so siblings stagger together.
 * - `data-split`: headings rise line by line out of a mask.
 */
export function useRevealAnimations(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.set('[data-reveal]', { autoAlpha: 0, y: 40 })
        ScrollTrigger.batch('[data-reveal]', {
          start: 'top 88%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }),
        })

        for (const heading of gsap.utils.toArray<HTMLElement>('[data-split]')) {
          SplitText.create(heading, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 110,
                duration: 1.2,
                ease: 'expo.out',
                stagger: 0.08,
                scrollTrigger: { trigger: heading, start: 'top 85%', once: true },
              }),
          })
        }
      })
    },
    { scope },
  )
}
