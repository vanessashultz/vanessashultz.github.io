import { formatPeriod, type Experience } from '@/content'
import { ArrowUpRightIcon, SparkIcon } from './icons'

interface ExperienceDetailsProps {
  experience: Experience
  /** Heading level, so the card nests correctly in either the site or the game dialog. */
  as?: 'h2' | 'h3'
}

/** "Dimensional Innovations" → "DI"; used when a role has no logo. */
const monogram = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()

/** The body of a role: shared by the site's cards and the game's discovery dialog. */
export function ExperienceDetails({ experience, as: Heading = 'h3' }: ExperienceDetailsProps) {
  const { title, organization, href, logo, period, highlights, awards, presentations } = experience

  return (
    <article className="flex flex-col gap-5">
      <header className="flex items-start gap-4">
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={organization}
          className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white p-2 shadow-lg shadow-black/30"
        >
          {logo ? (
            <img
              src={logo.src}
              alt={logo.alt}
              loading="lazy"
              decoding="async"
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <span aria-hidden className="text-lg font-semibold tracking-tight text-ink">
              {monogram(organization)}
            </span>
          )}
        </a>
        <div className="min-w-0">
          <p className="font-mono text-xs tracking-wide text-teal uppercase">
            {formatPeriod(period)}
          </p>
          <Heading className="mt-1 text-lg leading-snug font-semibold text-balance text-fg">
            {title}
          </Heading>
          <p className="text-sm text-fg-muted">{organization}</p>
        </div>
      </header>

      <ul className="flex flex-col gap-2.5 text-[0.95rem] leading-relaxed text-fg-muted">
        {highlights.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden className="mt-2.5 size-1 shrink-0 rounded-full bg-pink" />
            {item}
          </li>
        ))}
      </ul>

      {awards && awards.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-line pt-4">
          <p className="font-mono text-xs tracking-wide text-fg-subtle uppercase">Awards</p>
          {awards.map(({ name, description }) => (
            <p key={name} className="flex gap-3 text-sm leading-relaxed text-fg-muted">
              <SparkIcon className="mt-0.5 shrink-0 text-base text-pink" />
              <span>
                <strong className="font-semibold text-fg">{name}</strong> {description}
              </span>
            </p>
          ))}
        </section>
      )}

      {presentations && presentations.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-line pt-4">
          <p className="font-mono text-xs tracking-wide text-fg-subtle uppercase">Presentations</p>
          <ul className="flex flex-wrap gap-2">
            {presentations.map(({ name, href: link }) => (
              <li key={name}>
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-fg-muted transition-colors hover:border-teal/60 hover:text-fg"
                >
                  {name}
                  <ArrowUpRightIcon className="text-[0.9em]" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
