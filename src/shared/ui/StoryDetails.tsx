import type { StoryBeat } from '@/content'
import { RichText } from './RichText'

interface StoryDetailsProps {
  beat: StoryBeat
  as?: 'h2' | 'h3'
}

/** One "About" chapter. */
export function StoryDetails({ beat, as: Heading = 'h3' }: StoryDetailsProps) {
  return (
    <article className="flex flex-col gap-4">
      <Heading className="font-mono text-xs tracking-wide text-teal uppercase">
        {beat.title}
      </Heading>
      {beat.paragraphs.map((paragraph) => (
        <p key={paragraph} className="leading-relaxed text-fg-muted">
          <RichText text={paragraph} />
        </p>
      ))}
    </article>
  )
}
