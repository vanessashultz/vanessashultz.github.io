import type { Experience } from '@/content'
import { usePointerGlow } from '@/shared/hooks/usePointerGlow'
import { ExperienceDetails } from '@/shared/ui/ExperienceDetails'

export function ExperienceCard({ experience }: { experience: Experience }) {
  const glow = usePointerGlow<HTMLDivElement>()

  return (
    <div
      data-reveal
      {...glow}
      className="pointer-glow rounded-3xl p-6 transition-colors duration-500 surface hover:border-white/15 sm:p-8"
    >
      <ExperienceDetails experience={experience} />
    </div>
  )
}
