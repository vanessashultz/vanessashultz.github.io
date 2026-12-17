import { playIntentProps } from '@/app/views'
import { profile } from '@/content'
import { Button } from '@/shared/ui/Button'
import { MailIcon, PlayIcon } from '@/shared/ui/icons'
import { SocialLinks } from '@/shared/ui/SocialLinks'

const YEAR = new Date().getFullYear()

export function Contact({ onPlay }: { onPlay?: () => void }) {
  return (
    <footer
      id="contact"
      aria-labelledby="contact-title"
      className="relative overflow-hidden border-t border-line"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1/2 left-1/2 -z-10 size-[60rem] -translate-x-1/2 rounded-full bg-linear-to-tr from-pink/25 via-violet/20 to-teal/20 blur-[140px]"
      />
      <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-32 text-center sm:py-44">
        <p data-reveal className="font-mono text-xs tracking-[0.25em] text-fg-subtle uppercase">
          <span className="text-teal">04</span> — Contact
        </p>
        <h2
          id="contact-title"
          data-split
          className="mt-6 max-w-4xl text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl"
        >
          Let&apos;s build something meaningful.
        </h2>
        <div data-reveal className="mt-12 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-2 rounded-full bg-fg px-7 py-3.5 font-medium text-ink transition-all duration-300 ease-out-expo hover:scale-[1.03] hover:shadow-[0_0_40px_-6px_var(--color-pink)]"
          >
            <MailIcon /> Say hello
          </a>
          {onPlay && (
            <Button
              variant="ghost"
              onClick={onPlay}
              {...playIntentProps}
              icon={<PlayIcon className="text-xs" />}
              className="px-7 py-3.5 text-base"
            >
              Replay the voyage
            </Button>
          )}
        </div>
        <SocialLinks className="mt-10" />
      </div>
      <p className="pb-8 text-center font-mono text-[0.7rem] tracking-wider text-fg-subtle">
        © {YEAR} {profile.name} · Built with React, Three.js &amp; GSAP
      </p>
    </footer>
  )
}
