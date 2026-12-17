import { useRef } from 'react'
import { education, formatMonth, profile, skills } from '@/content'
import { gsap, SplitText, useGSAP } from '@/shared/lib/gsap'
import { Accent } from '@/shared/ui/Accent'
import { RichText } from '@/shared/ui/RichText'
import { GlassCard } from '../components/GlassCard'
import { StoryCard, type StoryLayout } from '../components/StoryCard'
import { SectionHeading } from '../components/SectionHeading'
import { MOTION_OK } from '../useRevealAnimations'

/**
 * Newest first. A stable sort, not a reverse, so entries earned the same month
 * keep their listed order (the degree before its minor).
 */
const educationNewestFirst = education.toSorted((a, b) => b.earned.localeCompare(a.earned))

/** Each chapter's card composition and its width on the six-column grid. */
const STORY_CARDS: Record<string, { layout: StoryLayout; span: string }> = {
  origin: { layout: 'feature', span: 'lg:col-span-4' },
  play: { layout: 'list', span: 'lg:col-span-3' },
  craft: { layout: 'quote', span: 'lg:col-span-3' },
  tinker: { layout: 'feature', span: 'lg:col-span-2' },
  home: { layout: 'figures', span: 'lg:col-span-4' },
}
const DEFAULT_STORY_CARD = { layout: 'feature', span: 'lg:col-span-3' } as const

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
        title={
          <>
            Hi, I&apos;m <Accent>{profile.shortName}.</Accent>
          </>
        }
      />
      <p
        ref={statementRef}
        className="mt-8 max-w-4xl text-3xl leading-tight font-medium tracking-tight text-balance sm:text-5xl"
      >
        <RichText text={profile.intro} emphasis="accent" />
      </p>

      <div className="mt-20 grid gap-6 lg:grid-cols-6">
        <figure
          data-reveal
          className="aspect-square w-full max-w-sm rounded-[2.25rem] p-2.5 glass lg:col-span-2 lg:aspect-auto lg:max-w-none"
        >
          <div className="size-full overflow-hidden rounded-[1.75rem] bg-ink-raised">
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

        {profile.story.map((beat) => {
          const { layout, span } = STORY_CARDS[beat.id] ?? DEFAULT_STORY_CARD
          return <StoryCard key={beat.id} beat={beat} layout={layout} className={span} />
        })}

        <GlassCard className="lg:col-span-2">
          <h3 className="text-sm font-medium text-fg">Education</h3>
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {educationNewestFirst.map(({ id, credential, school, earned }) => (
              <li key={id} className="py-3 last:pb-0">
                <p className="font-medium text-fg">{credential}</p>
                <p className="text-sm text-fg-muted">
                  {school} · {formatMonth(earned)}
                </p>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="lg:col-span-4">
          <h3 className="text-sm font-medium text-fg">Toolkit</h3>
          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {skills.map((group) => (
              <div key={group.id}>
                <dt className="text-sm text-fg-subtle">{group.name}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {group.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-white/6 px-2.5 py-1 text-xs text-fg-muted shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]"
                    >
                      {skill}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </GlassCard>
      </div>
    </section>
  )
}
