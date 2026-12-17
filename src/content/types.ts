/** Month precision is all a résumé needs: `YYYY-MM`. */
export type YearMonth = `${number}-${number}`

export interface Period {
  start: YearMonth
  /** `null` means the role is ongoing. */
  end: YearMonth | null
  /** Overrides the formatted range, e.g. "Summer 2022". */
  label?: string
}

export interface Award {
  name: string
  description: string
}

export interface Presentation {
  name: string
  href: string
}

export type ExperienceKind = 'work' | 'leadership'

export interface Experience {
  id: string
  kind: ExperienceKind
  title: string
  /** Compact name for tight spaces like the game HUD; falls back to `organization`. */
  shortTitle?: string
  organization: string
  href: string
  /** Falls back to a monogram of `organization` when there's no local logo. */
  logo?: { src: string; alt: string }
  period: Period
  /** One punchy line for the game card. */
  hook: string
  /** Two or three short takeaways for the game card; `highlights` keeps the full story. */
  keyPoints: readonly string[]
  highlights: readonly string[]
  awards?: readonly Award[]
  presentations?: readonly Presentation[]
}

export interface SocialLink {
  label: string
  href: string
}

/**
 * Prose with emphasis. Wrap a phrase in `**double asterisks**` to highlight it;
 * `splitHighlights` turns that into renderable segments.
 */
export type RichText = string

export interface StoryBeat {
  id: string
  title: string
  hook: string
  keyPoints: readonly string[]
  paragraphs: readonly RichText[]
  /** Optional headline numbers, shown big on the site's card for this chapter. */
  figures?: readonly { value: string; label: string }[]
}

export interface Degree {
  id: string
  credential: string
  school: string
  /** When it was earned, `YYYY-MM`. */
  earned: YearMonth
  hook: string
  keyPoints: readonly string[]
}

/** A family of tools, e.g. "Frontend". */
export interface SkillGroup {
  id: string
  name: string
  hook: string
  skills: readonly string[]
}

export interface Profile {
  name: string
  shortName: string
  role: string
  tagline: string
  email: string
  socials: readonly SocialLink[]
  intro: RichText
  story: readonly StoryBeat[]
}
