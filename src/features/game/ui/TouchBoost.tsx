/** Hold-to-boost control for touch screens, where there is no space bar or mouse button. */
export function TouchBoost({ onBoost }: { onBoost: (active: boolean) => void }) {
  return (
    <button
      type="button"
      aria-label="Hold to boost"
      onPointerDown={() => onBoost(true)}
      onPointerUp={() => onBoost(false)}
      onPointerCancel={() => onBoost(false)}
      onPointerLeave={() => onBoost(false)}
      className="absolute right-5 bottom-20 z-10 grid size-16 touch-none place-items-center rounded-full font-mono text-[0.6rem] tracking-[0.2em] text-fg-muted uppercase glass select-none active:scale-95 active:text-fg pointer-fine:hidden"
    >
      Boost
    </button>
  )
}
