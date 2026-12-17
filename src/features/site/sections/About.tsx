import { useRef } from 'react'
import { education, formatMonth, profile, skills } from '@/content'
import { gsap, SplitText, useGSAP } from '@/shared/lib/gsap'
import { RichText } from '@/shared/ui/RichText'
import { StoryDetails } from '@/shared/ui/StoryDetails'
import { SectionHeading } from '../components/SectionHeading'
import { MOTION_OK } from '../useRevealAnimations'

export function About() {
  const statementRef = useRef<HTMLParagraphElement>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      // Words light up one by one as the statement scrolls through the viewport.
      SplitText.create(statementRef.current, {
        type: 'words',
        autoSplit: true,
        onSplit: (self) =>
          gsap.fromTo(
            self.words,
            { opacity: 0.15 },
            {
              opacity: 1,
              ease: 'none',
              stagger: 0.1,
              scrollTrigger: {
                trigger: statementRef.current,
                start: 'top 80%',
                end: 'bottom 45%',
                scrub: true,
              },
            },
          ),
      })
    })
  })

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative mx-auto max-w-6xl px-6 py-32 sm:py-44"
    >
      <SectionHeading
        id="about-title"
        index="01"
        eyebrow="About"
        title="From speech pathology to software."
      />

      <p
        ref={statementRef}
        className="mt-16 max-w-4xl text-3xl leading-tight font-medium tracking-tight text-balance sm:text-5xl"
      >
        <RichText text={profile.intro} />
      </p>

      <div className="mt-20 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <figure
          data-reveal
          className="relative aspect-square self-start overflow-hidden rounded-[2rem] bg-linear-to-br from-violet/40 via-pink/25 to-teal/30 p-px lg:sticky lg:top-28"
        >
          <div className="size-full overflow-hidden rounded-[calc(2rem-1px)] bg-ink-raised">
            <img
              src="/avatar.svg"
              alt={`Illustrated avatar of ${profile.name}`}
              width={600}
              height={600}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </div>
        </figure>

        <div className="flex flex-col gap-6">
          {profile.story.map((beat) => (
            <div key={beat.id} data-reveal className="rounded-3xl p-6 surface sm:p-8">
              <StoryDetails beat={beat} />
            </div>
          ))}

          <section data-reveal className="rounded-3xl p-6 surface sm:p-8">
            <h3 className="font-mono text-xs tracking-wide text-teal uppercase">Education</h3>
            <ul className="mt-4 flex flex-col gap-2">
              {education.toReversed().map(({ id, credential, school, earned }) => (
                <li key={id} className="rounded-xl border border-line px-4 py-3">
                  <p className="font-medium text-fg">{credential}</p>
                  <p className="text-sm text-fg-muted">
                    {school} · {formatMonth(earned)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section data-reveal className="rounded-3xl p-6 surface sm:p-8">
            <h3 className="font-mono text-xs tracking-wide text-teal uppercase">Toolkit</h3>
            <dl className="mt-4 flex flex-col gap-4">
              {skills.map((group) => (
                <div key={group.id}>
                  <dt className="text-sm font-medium text-fg">{group.name}</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {group.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-muted"
                      >
                        {skill}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </section>
  )
}
