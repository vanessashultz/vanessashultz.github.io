import type { ComponentPropsWithoutRef } from 'react'
import { usePointerGlow } from '@/shared/hooks/usePointerGlow'
import { useLiquidLens } from '@/shared/hooks/useLiquidLens'

/** A clear glass panel with refracting edges and light that follows the pointer. */
export function GlassCard({ className = '', ...props }: ComponentPropsWithoutRef<'div'>) {
  const lensRef = useLiquidLens<HTMLDivElement>({ bezel: 22, depth: 56 })
  const glow = usePointerGlow<HTMLDivElement>()

  return (
    <div
      ref={lensRef}
      data-reveal
      {...glow}
      className={`pointer-glow rounded-3xl p-6 glass sm:p-8 ${className}`}
      {...props}
    />
  )
}
