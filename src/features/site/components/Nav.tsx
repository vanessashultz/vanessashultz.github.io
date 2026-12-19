import { useState } from 'react'
import { playIntentProps } from '@/app/views'
import { profile } from '@/content'
import { useLiquidLens } from '@/shared/hooks/useLiquidLens'
import { ScrollTrigger, useGSAP } from '@/shared/lib/gsap'
import { PlayIcon } from '@/shared/ui/icons'

const LINKS = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'contact', label: 'Contact' },
] as const

export function Nav({ onPlay }: { onPlay?: () => void }) {
  const [active, setActive] = useState<string>()
  const lensRef = useLiquidLens<HTMLElement>({ bezel: 16, depth: 40 })

  useGSAP(() => {
    for (const { id } of LINKS) {
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: ({ isActive }) => isActive && setActive(id),
        onLeaveBack: () => id === 'about' && setActive(undefined),
      })
    }
  })

  return (
    <nav
      ref={lensRef}
      aria-label="Primary"
      className="fixed inset-x-0 top-4 z-50 mx-auto flex w-fit items-center gap-1 rounded-full p-1.5 glass [--glass-blur:8px]"
    >
      <a href="#top" className="px-4 font-display text-lg tracking-wider uppercase">
        {profile.shortName}
      </a>
      <ul className="hidden items-center sm:flex">
        {LINKS.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              className="block rounded-full px-4 py-2 text-sm text-fg-muted transition-colors duration-300 hover:text-fg aria-[current]:bg-white/12 aria-[current]:text-fg aria-[current]:shadow-[inset_0_1px_0_rgb(255_255_255/0.15)]"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
      {onPlay && (
        <button
          type="button"
          onClick={onPlay}
          {...playIntentProps}
          className="inline-flex items-center gap-2 rounded-full bg-fg px-4 py-2 text-sm font-medium text-ink transition-transform duration-300 hover:scale-[1.04]"
        >
          <PlayIcon className="text-xs" /> Play
        </button>
      )}
    </nav>
  )
}
