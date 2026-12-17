import type { ReactNode } from 'react'

/**
 * The one accent voice on the page: a serif italic set into the sans. Sized up a
 * touch because the serif's x-height runs smaller than Geist's.
 */
export function Accent({ children }: { children: ReactNode }) {
  return (
    <em className="font-serif text-[1.1em] leading-none font-normal text-fg italic">{children}</em>
  )
}
