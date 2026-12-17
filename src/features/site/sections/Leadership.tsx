import { leadership } from '@/content'
import { ExperienceCard } from '../components/ExperienceCard'
import { SectionHeading } from '../components/SectionHeading'

const roles = leadership.toReversed()

export function Leadership() {
  return (
    <section
      id="leadership"
      aria-labelledby="leadership-title"
      className="relative mx-auto max-w-6xl px-6 py-32 sm:py-44"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/4 -z-10 mx-auto h-2/3 max-w-3xl rounded-full bg-violet/10 blur-[120px]"
      />
      <SectionHeading
        id="leadership-title"
        index="03"
        eyebrow="Leadership & speaking"
        title="Teaching, speaking & lifting others up."
      />
      {/* CSS columns give a masonry layout for cards of very different heights. */}
      <div className="mt-16 columns-1 gap-6 lg:columns-2 [&>*]:mb-6 [&>*]:break-inside-avoid">
        {roles.map((role) => (
          <ExperienceCard key={role.id} experience={role} />
        ))}
      </div>
    </section>
  )
}
