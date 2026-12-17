import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useLiquidLens } from '@/shared/hooks/useLiquidLens'

type Variant = 'primary' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-fg text-ink shadow-[inset_0_-2px_6px_rgb(0_0_0/0.15),0_10px_30px_-10px_rgb(255_255_255/0.45)] hover:scale-[1.03] active:scale-[0.98]',
  ghost: 'glass text-fg hover:bg-white/10 active:scale-[0.98]',
}

export function Button({
  variant = 'primary',
  icon,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const lensRef = useLiquidLens<HTMLButtonElement>({ bezel: 12, depth: 28 })

  return (
    <button
      ref={variant === 'ghost' ? lensRef : undefined}
      type="button"
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-300 ease-out-expo ${variants[variant]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
