import type { Period, RichText, YearMonth } from './types'

const monthYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function toDate(value: YearMonth): Date {
  const [year, month] = value.split('-').map(Number)
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1))
}

export function formatMonth(value: YearMonth): string {
  return monthYear.format(toDate(value))
}

export function formatPeriod({ start, end, label }: Period): string {
  if (label) return label
  const from = formatMonth(start)
  const to = end ? formatMonth(end) : 'Present'
  return `${from} – ${to}`
}

export function startYear({ start }: Period): string {
  return start.slice(0, 4)
}

export interface TextSegment {
  text: string
  highlighted: boolean
}

/** Splits `**marked**` phrases out of prose so the UI can style them. */
export function splitHighlights(source: RichText): TextSegment[] {
  return source
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**')
        ? { text: part.slice(2, -2), highlighted: true }
        : { text: part, highlighted: false },
    )
}
