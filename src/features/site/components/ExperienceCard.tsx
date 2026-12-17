import type { Experience } from '@/content'
import { ExperienceDetails } from '@/shared/ui/ExperienceDetails'
import { GlassCard } from './GlassCard'

export function ExperienceCard({ experience }: { experience: Experience }) {
  return (
    <GlassCard>
      <ExperienceDetails experience={experience} />
    </GlassCard>
  )
}
