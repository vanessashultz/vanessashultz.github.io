/** Device-pixel-ratio steps, best first. The governor walks down this list under load. */
export const DPR_LEVELS = [1.5, 1.25, 1, 0.75] as const

const SAMPLE_FRAMES = 90
const SLOW_FRAME_MS = 20
const FAST_FRAME_MS = 11

/**
 * Watches frame times and suggests a pixel ratio. It drops a level when the
 * average frame is slow, and climbs back at most once, so it never oscillates.
 */
export class QualityGovernor {
  private level: number
  private samples = 0
  private total = 0
  private climbed = false

  constructor(maxDpr: number) {
    const fit = DPR_LEVELS.findIndex((dpr) => dpr <= maxDpr)
    this.level = fit === -1 ? DPR_LEVELS.length - 1 : fit
  }

  get dpr(): number {
    return DPR_LEVELS[this.level] ?? 1
  }

  /** Feed one frame's duration; returns the new DPR when it should change. */
  sample(frameMs: number): number | null {
    this.total += frameMs
    this.samples += 1
    if (this.samples < SAMPLE_FRAMES) return null

    const average = this.total / this.samples
    this.total = 0
    this.samples = 0

    if (average > SLOW_FRAME_MS && this.level < DPR_LEVELS.length - 1) {
      this.level += 1
      return this.dpr
    }
    if (average < FAST_FRAME_MS && this.level > 0 && !this.climbed) {
      this.level -= 1
      this.climbed = true
      return this.dpr
    }
    return null
  }
}
