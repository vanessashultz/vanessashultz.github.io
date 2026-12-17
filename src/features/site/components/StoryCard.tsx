import type { StoryBeat } from '@/content'
import { PlayIcon } from '@/shared/ui/icons'
import { RichText } from '@/shared/ui/RichText'
import { GlassCard } from './GlassCard'

/**
 * How a chapter is composed on its card, so the About grid reads as a set of
 * different objects rather than one box repeated:
 * - `feature`: headline over the full story, in two columns once there is room;
 * - `list`: headline over the key points, like a "now playing" list;
 * - `quote`: the hook set large in the serif, the story small beneath;
 * - `figures`: the story up top, the chapter's numbers set big along the bottom.
 */
export type StoryLayout = 'feature' | 'list' | 'quote' | 'figures'

interface StoryCardProps {
  beat: StoryBeat
  layout: StoryLayout
  className?: string
}

export function StoryCard({ beat, layout, className = '' }: StoryCardProps) {
  // A chapter with no numbers to show falls back to the plain feature layout.
  const resolved = layout === 'figures' && !beat.figures?.length ? 'feature' : layout

  return (
    <GlassCard className={`@container flex flex-col ${className}`}>
      <p className="text-sm text-fg-subtle">{beat.title}</p>
      <StoryBody beat={beat} layout={resolved} />
    </GlassCard>
  )
}

function Paragraphs({ beat, className = '' }: { beat: StoryBeat; className?: string }) {
  return beat.paragraphs.map((paragraph) => (
    <p key={paragraph} className={`leading-relaxed text-fg-muted ${className}`}>
      <RichText text={paragraph} />
    </p>
  ))
}

function StoryBody({ beat, layout }: { beat: StoryBeat; layout: StoryLayout }) {
  switch (layout) {
    case 'feature':
      return (
        <>
          <h3 className="mt-3 text-3xl leading-tight font-semibold tracking-tight text-balance">
            {beat.hook}
          </h3>
          <div className="mt-6 gap-8 @2xl:columns-2 [&>p]:mb-4 [&>p]:break-inside-avoid">
            <Paragraphs beat={beat} />
          </div>
        </>
      )

    case 'list':
      return (
        <>
          <h3 className="mt-3 text-2xl leading-tight font-semibold tracking-tight text-balance">
            {beat.hook}
          </h3>
          <ul className="mt-auto divide-y divide-line pt-8">
            {beat.keyPoints.map((point) => (
              <li key={point} className="flex items-center gap-3 py-3 text-fg">
                <PlayIcon aria-hidden className="shrink-0 text-[0.6rem] text-pink" />
                {point}
              </li>
            ))}
          </ul>
        </>
      )

    case 'quote':
      return (
        <>
          <h3 className="mt-auto pt-10 font-serif text-5xl leading-[0.95] text-balance text-fg italic">
            {beat.hook}
          </h3>
          <Paragraphs beat={beat} className="mt-5 text-sm" />
        </>
      )

    case 'figures':
      return (
        <>
          <h3 className="mt-3 text-2xl leading-tight font-semibold tracking-tight text-balance">
            {beat.hook}
          </h3>
          <Paragraphs beat={beat} className="mt-3 max-w-prose text-sm" />
          {/* Pinned to the bottom, so a card stretched by its row fills from both ends. */}
          <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-4 pt-8 @xl:gap-x-14">
            {beat.figures?.map(({ value, label }) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="mt-2 text-sm text-fg-muted">{label}</dt>
                <dd className="font-display text-6xl leading-none tracking-wide @xl:text-[clamp(4rem,13cqi,7.5rem)]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )
  }
}
