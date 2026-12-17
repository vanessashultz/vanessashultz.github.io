import { useRef, useState } from 'react'
import { startYear, work } from '@/content'
import { gsap, ScrollTrigger, useGSAP } from '@/shared/lib/gsap'
import { Accent } from '@/shared/ui/Accent'
import { ExperienceCard } from '../components/ExperienceCard'
import { SectionHeading } from '../components/SectionHeading'
import { MOTION_OK } from '../useRevealAnimations'

/** Newest first on the site; the game flies the same roles oldest → newest. */
const roles = work.toReversed()

export function Work() {
  const sectionRef = useRef<HTMLElement>(null)
  const [activeId, setActiveId] = useState(roles[0]?.id)

  useGSAP(
    () => {
      for (const { id } of roles) {
        ScrollTrigger.create({
          trigger: `#role-${id}`,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: ({ isActive }) => isActive && setActiveId(id),
        })
      }

      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          '[data-work-progress]',
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-work-list]',
              start: 'top 55%',
              end: 'bottom 55%',
              scrub: true,
            },
          },
        )
      })
    },
    { scope: sectionRef },
  )

  return (
    <section
      ref={sectionRef}
      id="work"
      aria-labelledby="work-title"
      className="relative mx-auto grid max-w-6xl gap-12 px-6 py-32 sm:py-44 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]"
    >
      <div className="flex flex-col gap-10 lg:sticky lg:top-32 lg:self-start">
        <SectionHeading
          id="work-title"
          title={
            <>
              Where I&apos;ve <Accent>shipped.</Accent>
            </>
          }
        />

        <ol className="relative hidden flex-col gap-1 pl-5 lg:flex">
          <span aria-hidden className="absolute top-0 left-0 h-full w-px bg-line" />
          <span
            aria-hidden
            data-work-progress
            className="absolute top-0 left-0 h-full w-px origin-top bg-fg/70"
          />
          {roles.map(({ id, organization, period }) => (
            <li key={id}>
              <a
                href={`#role-${id}`}
                aria-current={activeId === id ? 'step' : undefined}
                className="group flex items-baseline justify-between gap-4 py-2 text-fg-subtle transition-colors duration-500 hover:text-fg-muted aria-[current]:text-fg"
              >
                <span className="text-lg font-medium">{organization}</span>
                <span className="font-mono text-xs">{startYear(period)}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>

      <div data-work-list className="flex flex-col gap-6">
        {roles.map((role) => (
          <div key={role.id} id={`role-${role.id}`} className="scroll-mt-28">
            <ExperienceCard experience={role} />
          </div>
        ))}
      </div>
    </section>
  )
}
