import { leadership } from '@/content'
import { Accent } from '@/shared/ui/Accent'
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
      <SectionHeading
        id="leadership-title"
        title={
          <>
            Teaching, speaking &amp; <Accent>lifting others up.</Accent>
          </>
        }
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
