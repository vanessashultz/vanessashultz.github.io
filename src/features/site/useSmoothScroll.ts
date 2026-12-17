import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect } from 'react'
import { gsap, ScrollTrigger } from '@/shared/lib/gsap'
import { prefersReducedMotion } from '@/shared/lib/media'

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so scroll and ScrollTrigger
 * share a single requestAnimationFrame loop. Skipped entirely for reduced motion.
 *
 * @param initialTarget section id to land on before smoothing starts
 */
export function useSmoothScroll(initialTarget?: string) {
  useEffect(() => {
    if (initialTarget) document.getElementById(initialTarget)?.scrollIntoView()
    ScrollTrigger.refresh()
    if (prefersReducedMotion()) return

    const lenis = new Lenis({ autoRaf: false, anchors: true })
    const raf = (time: number) => lenis.raf(time * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [initialTarget])
}
