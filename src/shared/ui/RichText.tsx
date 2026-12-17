import { splitHighlights, type RichText as RichTextSource } from '@/content'

export function RichText({ text }: { text: RichTextSource }) {
  return splitHighlights(text).map(({ text: part, highlighted }, index) =>
    highlighted ? (
      <strong key={index} className="text-gradient font-semibold">
        {part}
      </strong>
    ) : (
      part
    ),
  )
}
