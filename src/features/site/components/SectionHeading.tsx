interface SectionHeadingProps {
  index: string
  eyebrow: string
  title: string
  id?: string
}

export function SectionHeading({ index, eyebrow, title, id }: SectionHeadingProps) {
  return (
    <header className="flex flex-col gap-4">
      <p data-reveal className="font-mono text-xs tracking-[0.25em] text-fg-subtle uppercase">
        <span className="text-teal">{index}</span> — {eyebrow}
      </p>
      <h2
        id={id}
        data-split
        className="max-w-3xl text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl"
      >
        {title}
      </h2>
    </header>
  )
}
