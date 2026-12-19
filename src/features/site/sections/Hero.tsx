import { useRef } from 'react'
import { profile } from '@/content'
import { gsap, SplitText, useGSAP } from '@/shared/lib/gsap'
import { SocialLinks } from '@/shared/ui/SocialLinks'
import { MOTION_OK } from '../useRevealAnimations'

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        SplitText.create('[data-hero-name]', {
          type: 'words,chars', // words keep each name intact when the line wraps
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.chars, {
              yPercent: 60,
              autoAlpha: 0,
              filter: 'blur(12px)',
              duration: 1.6,
              ease: 'expo.out',
              stagger: { each: 0.045, from: 'center' },
            }),
        })

        gsap.from('[data-hero-fade]', {
          autoAlpha: 0,
          y: 20,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.12,
          delay: 0.7,
        })

        // Drift the content up and away as the visitor scrolls into the page.
        gsap.to('[data-hero-content]', {
          yPercent: -30,
          autoAlpha: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })
      })
    },
    { scope: sectionRef },
  )

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative isolate flex h-svh items-center overflow-hidden"
    >
      <div
        data-hero-content
        className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-6 text-center"
      >
        <p data-hero-fade className="rounded-full px-4 py-1.5 text-sm text-fg-muted glass">
          {profile.role}
        </p>
        <h1
          data-hero-name
          className="mt-6 font-display text-[clamp(2.25rem,7vw,6rem)] leading-[1.05] tracking-[0.06em] text-balance uppercase"
        >
          {profile.name}
        </h1>
        <p data-hero-fade className="mt-8 max-w-xl text-lg text-pretty text-fg-muted sm:text-xl">
          {profile.tagline}
        </p>
        <div data-hero-fade className="mt-8">
          <SocialLinks />
        </div>
      </div>

      <a
        href="#about"
        data-hero-fade
        className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-xs text-fg-subtle [@media(max-height:760px)]:hidden"
      >
        Scroll
        <span aria-hidden className="h-10 w-px bg-linear-to-b from-fg-subtle to-transparent" />
      </a>
    </section>
  )
}
