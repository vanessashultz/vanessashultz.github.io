import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: ReactNode
  id?: string
}

export function SectionHeading({ title, id }: SectionHeadingProps) {
  return (
    <h2
      id={id}
      data-split
      className="max-w-3xl text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl"
    >
      {title}
    </h2>
  )
}
