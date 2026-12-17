import { splitHighlights, type RichText as RichTextSource } from '@/content'
import { Accent } from './Accent'

interface RichTextProps {
  text: RichTextSource
  /**
   * How highlights render. The serif accent only reads well at display sizes,
   * so body copy gets a plain, brighter weight instead.
   */
  emphasis?: 'strong' | 'accent'
}

export function RichText({ text, emphasis = 'strong' }: RichTextProps) {
  return splitHighlights(text).map(({ text: part, highlighted }, index) => {
    if (!highlighted) return part
    return emphasis === 'accent' ? (
      <Accent key={index}>{part}</Accent>
    ) : (
      <strong key={index} className="font-medium text-fg">
        {part}
      </strong>
    )
  })
}
