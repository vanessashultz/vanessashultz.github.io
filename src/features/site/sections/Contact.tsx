import { playIntentProps } from '@/app/views'
import { profile } from '@/content'
import { Accent } from '@/shared/ui/Accent'
import { Button } from '@/shared/ui/Button'
import { MailIcon, PlayIcon } from '@/shared/ui/icons'
import { SocialLinks } from '@/shared/ui/SocialLinks'

const YEAR = new Date().getFullYear()

export function Contact({ onPlay }: { onPlay?: () => void }) {
  return (
    <footer id="contact" aria-labelledby="contact-title" className="relative">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-32 text-center sm:py-44">
        <h2
          id="contact-title"
          data-split
          className="max-w-4xl text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl"
        >
          Say <Accent>hello.</Accent>
        </h2>
        <p data-reveal className="mt-6 max-w-md text-lg text-pretty text-fg-muted">
          I read every email, whether it&apos;s about a role, a talk or a robot.
        </p>
        <div data-reveal className="mt-12 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-2 rounded-full bg-fg px-7 py-3.5 font-medium text-ink shadow-[inset_0_-2px_6px_rgb(0_0_0/0.15),0_10px_30px_-10px_rgb(255_255_255/0.45)] transition-transform duration-300 ease-out-expo hover:scale-[1.03] active:scale-[0.98]"
          >
            <MailIcon /> Email me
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
      <p className="-mt-5 pb-8 text-center font-mono text-[0.65rem] tracking-wider text-fg-subtle/70">
        Ship adapted from{' '}
        <a
          href="https://sketchfab.com/3d-models/spaceship-70e786969e70447c86bc4168df8ccbcd"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-fg-muted"
        >
          “Spaceship” by Darren McNerney 3D
        </a>{' '}
        · outpost from{' '}
        <a
          href="https://sketchfab.com/3d-models/unsc-base-a8c0114b383a476bb27f8b11da8461a3"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-fg-muted"
        >
          “UNSC BASE” by Hakuru15
        </a>{' '}
        ·{' '}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-fg-muted"
        >
          CC BY 4.0
        </a>
      </p>
    </footer>
  )
}
