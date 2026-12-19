import { playIntentProps } from '@/app/views'
import { profile } from '@/content'
import { AuroraCanvas } from '@/features/aurora/AuroraCanvas'
import { Button } from '@/shared/ui/Button'
import { ArrowUpRightIcon, PlayIcon } from '@/shared/ui/icons'

interface IntroScreenProps {
  onPlay: () => void
  onSkip: () => void
}

const CONTROLS = [
  ['Steer', 'mouse · touch · WASD'],
  ['Boost', 'hold space'],
  ['Length', '≈ 4 min'],
] as const

/** The front door: pure HTML/CSS plus the tiny aurora shader, so it paints instantly. */
export function IntroScreen({ onPlay, onSkip }: IntroScreenProps) {
  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <AuroraCanvas />
      <div aria-hidden className="pointer-events-none absolute inset-0 animate-twinkle starfield" />

      <header className="relative flex items-center justify-between px-6 py-5 sm:px-10">
        <p className="font-display text-xl tracking-wider uppercase">{profile.shortName}</p>
        <button
          type="button"
          onClick={onSkip}
          className="group inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-fg-muted transition-colors hover:text-fg"
        >
          Skip to portfolio
          <ArrowUpRightIcon className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </header>

      <section className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="animate-rise font-mono text-xs tracking-[0.25em] text-teal uppercase">
          {profile.name} · {profile.role}
        </p>
        <h1 className="mt-6 animate-rise text-5xl leading-[1.05] font-semibold tracking-tight text-balance [animation-delay:120ms] sm:text-7xl">
          Every world is a chapter of my <span className="text-gradient">story</span>.
        </h1>
        <p className="mt-6 max-w-xl animate-rise text-lg text-pretty text-fg-muted [animation-delay:240ms]">
          Fly between five small planets. Land, skim the surface, and scan each outpost to discover
          who I am, where I&apos;ve worked, and what I&apos;ve led.
        </p>
        <div className="mt-10 flex animate-rise flex-wrap items-center justify-center gap-3 [animation-delay:360ms]">
          <Button
            onClick={onPlay}
            icon={<PlayIcon />}
            className="px-7 py-3.5 text-base"
            {...playIntentProps}
          >
            Play the voyage
          </Button>
          <Button variant="ghost" onClick={onSkip} className="px-7 py-3.5 text-base">
            View portfolio
          </Button>
        </div>
      </section>

      <footer className="relative flex animate-rise flex-wrap justify-center gap-x-8 gap-y-2 px-6 pb-8 font-mono text-[0.7rem] tracking-wider text-fg-subtle uppercase [animation-delay:520ms]">
        {CONTROLS.map(([label, value]) => (
          <p key={label}>
            <span className="text-fg-muted">{label}</span> · {value}
          </p>
        ))}
      </footer>
    </main>
  )
}
