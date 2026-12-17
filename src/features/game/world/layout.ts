import { Vector3 } from 'three'
import { SURFACE } from '../config'
import { seededRandom } from '../engine/random'

export interface MotePosition {
  x: number
  y: number
  z: number
}

/** A dozen orbs per warp: few enough that each one is worth chasing. */
const ORBS_PER_WARP = 16
/** Clear space after the jump and before the planet. */
const START_Z = -50
const END_MARGIN = 70
/** Orbs range across most of the corridor... */
const SPREAD = 0.8
/** ...and each is a real swerve from the last, but always a reachable one. */
export const MOTE_STEP = 0.7
/** How far chase orbs stray from the golden orb's line. */
const GOLDEN_JITTER = 0.4

/**
 * Stardust for one warp: single orbs strung along a wandering line down the
 * corridor, so following them is a gentle weave. Past where the golden orb
 * waits (`golden`, if there is one), they line its escape route instead, so
 * chasing it keeps your combo going. Sorted nearest-first so the engine can
 * walk it.
 */
export function layoutWarpLane(
  length: number,
  bounds: { x: number; y: number },
  seed: number,
  golden?: { x: number; y: number; z: number },
): MotePosition[] {
  const random = seededRandom(seed)
  const limit = { x: bounds.x * SPREAD, y: bounds.y * SPREAD }
  const spacing = (length + START_Z - END_MARGIN) / ORBS_PER_WARP
  const motes: MotePosition[] = []
  let x = 0
  let y = 0
  for (let i = 0; i < ORBS_PER_WARP; i++) {
    const z = START_Z - i * spacing
    if (golden && z < golden.z) {
      // On the chase: right on the wisp's line, give or take a little.
      x = golden.x + (random() * 2 - 1) * GOLDEN_JITTER
      y = golden.y + (random() * 2 - 1) * GOLDEN_JITTER
    } else {
      x = clamp(x + (random() * 2 - 1) * bounds.x * MOTE_STEP, limit.x)
      y = clamp(y + (random() * 2 - 1) * bounds.y * MOTE_STEP, limit.y)
    }
    motes.push({ x, y, z })
  }
  return motes
}

function clamp(value: number, limit: number) {
  return Math.max(-limit, Math.min(limit, value))
}

/** Where a warp's golden orb waits: off to one side, so you have to go for it. */
export function layoutGoldenOrb(bounds: { x: number; y: number }, seed: number) {
  const random = seededRandom(seed * 31 + 5)
  const side = random() < 0.5 ? -1 : 1
  return {
    x: side * bounds.x * (0.6 + random() * 0.25),
    y: (random() < 0.5 ? -1 : 1) * bounds.y * (0.35 + random() * 0.3),
  }
}

/**
 * Stardust on a planet, as directions from its centre: a few orbs on each
 * stretch from the landing point to the next outpost, bowed off the straight
 * line so the shortest route misses them.
 */
export function layoutSurfaceOrbs(start: Vector3, outposts: readonly Vector3[], seed: number) {
  const random = seededRandom(seed * 17 + 3)
  const orbs: Vector3[] = []
  const normal = new Vector3()
  let from = start
  for (const to of outposts) {
    normal.crossVectors(from, to).normalize()
    const bow = SURFACE.orbs.bow * (random() < 0.5 ? -1 : 1)
    for (let i = 1; i <= SURFACE.orbs.perLeg; i++) {
      const t = i / (SURFACE.orbs.perLeg + 1)
      const point = slerpDirection(from, to, t)
      orbs.push(point.addScaledVector(normal, bow * Math.sin(t * Math.PI)).normalize())
    }
    from = to
  }
  return orbs
}

function slerpDirection(a: Vector3, b: Vector3, t: number) {
  const angle = a.angleTo(b)
  if (angle < 1e-5) return a.clone()
  const sin = Math.sin(angle)
  return a
    .clone()
    .multiplyScalar(Math.sin((1 - t) * angle) / sin)
    .addScaledVector(b, Math.sin(t * angle) / sin)
}
