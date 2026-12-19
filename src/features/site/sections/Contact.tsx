import { playIntentProps } from '@/app/views'
import { profile } from '@/content'
import { Accent } from '@/shared/ui/Accent'
import { Button } from '@/shared/ui/Button'
import { MailIcon, PlayIcon } from '@/shared/ui/icons'
import { SocialLinks } from '@/shared/ui/SocialLinks'

const YEAR = new Date().getFullYear()

const CREDIT_LINK = 'underline underline-offset-2 hover:text-fg-muted'

/** The game's Sketchfab models, all CC BY 4.0: the license requires these credits. */
const MODEL_CREDITS = [
  {
    role: 'ship',
    title: 'Spaceship',
    author: 'Darren McNerney 3D',
    url: 'https://sketchfab.com/3d-models/spaceship-70e786969e70447c86bc4168df8ccbcd',
  },
  {
    role: 'outposts',
    title: 'UNSC BASE',
    author: 'Hakuru15',
    url: 'https://sketchfab.com/3d-models/unsc-base-a8c0114b383a476bb27f8b11da8461a3',
  },
  {
    role: 'planets',
    title: 'Alkmini',
    author: 'Digital3dWorld',
    url: 'https://sketchfab.com/3d-models/alkmini-2edf1f49a95342c08a90f6f65035d2ae',
  },
  {
    role: '',
    title: 'Gas Giant (Blue)',
    author: 'Michael D. Theodore H.',
    url: 'https://sketchfab.com/3d-models/gas-giant-blue-6df8616351a94ec598da8f57cf1b8b81',
  },
  {
    role: '',
    title: 'Alien Planet',
    author: 'dnslv',
    url: 'https://sketchfab.com/3d-models/alien-planet-bbb2e0eeb0b34247b8a70655c780fad5',
  },
  {
    role: '',
    title: 'Purple Planet',
    author: 'Yo.Ri',
    url: 'https://sketchfab.com/3d-models/purple-planet-264eb22207184fc99a5e3b1279a763b8',
  },
  {
    role: 'moons',
    title: 'Moon',
    author: 'Nestaeric',
    url: 'https://sketchfab.com/3d-models/moon-e6d36bb905ed42049a234e7be571d8a3',
  },
  {
    role: 'galaxy collision',
    title: 'Galaxy Collision 1- Milky Way x Andromeda',
    author: 'ADITYA 3D',
    url: 'https://sketchfab.com/3d-models/galaxy-collision-1-milky-way-x-andromeda-0ec6b1f811684bfca7abe3ea78221fe5',
  },
]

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
        Game models adapted from{' '}
        {MODEL_CREDITS.map(({ role, title, author, url }, i) => (
          <span key={url}>
            {i > 0 && ' · '}
            {role}{' '}
            <a href={url} target="_blank" rel="noreferrer" className={CREDIT_LINK}>
              “{title}” by {author}
            </a>
          </span>
        ))}{' '}
        ·{' '}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
          className={CREDIT_LINK}
        >
          CC BY 4.0
        </a>
      </p>
    </footer>
  )
}
