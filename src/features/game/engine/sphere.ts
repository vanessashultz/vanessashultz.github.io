import { Vector3 } from 'three'
import { seededRandom } from './random'

/**
 * Where something is on a planet and which way it faces. `up` is the unit
 * vector from the planet's centre (so it doubles as the position) and
 * `heading` is a unit tangent: the direction of travel.
 */
export interface SurfacePose {
  up: Vector3
  heading: Vector3
}

const axis = new Vector3()
const tangent = new Vector3()

export const createPose = (up: Vector3, heading: Vector3): SurfacePose => ({
  up: up.clone().normalize(),
  heading: heading.clone().normalize(),
})

export const clonePose = ({ up, heading }: SurfacePose): SurfacePose => ({
  up: up.clone(),
  heading: heading.clone(),
})

/** Moves forward along the great circle by `angle` radians. Mutates `pose`. */
export function advance(pose: SurfacePose, angle: number): void {
  axis.crossVectors(pose.up, pose.heading).normalize()
  pose.up.applyAxisAngle(axis, angle).normalize()
  pose.heading.applyAxisAngle(axis, angle)
  // Re-orthogonalise so float error never tilts the heading off the surface.
  pose.heading.addScaledVector(pose.up, -pose.heading.dot(pose.up)).normalize()
}

/** Turns in place; positive is a left turn seen from above. Mutates `pose`. */
export function turn(pose: SurfacePose, angle: number): void {
  pose.heading.applyAxisAngle(pose.up, angle).normalize()
}

/** Angle between two points on the unit sphere. */
export const angularDistance = (a: Vector3, b: Vector3) =>
  Math.acos(Math.min(1, Math.max(-1, a.dot(b))))

/**
 * Signed turn from the current heading toward `target` (a point on the unit
 * sphere): positive means turn left. Zero when the target is right underfoot.
 */
export function bearingTo(pose: SurfacePose, target: Vector3): number {
  tangent.copy(target).addScaledVector(pose.up, -target.dot(pose.up))
  if (tangent.lengthSq() < 1e-10) return 0
  tangent.normalize()
  axis.crossVectors(pose.heading, tangent)
  return Math.atan2(axis.dot(pose.up), pose.heading.dot(tangent))
}

/**
 * Lays outposts along a meandering trail from the landing point, so each one
 * is a short hop from the last and none crowd each other.
 */
export function layoutTrail(count: number, start: SurfacePose, spacing: number, seed: number) {
  const random = seededRandom(seed)
  const walker = clonePose(start)
  const points: Vector3[] = []
  for (let i = 0; i < count; i++) {
    turn(walker, (random() - 0.5) * 1.3)
    advance(walker, spacing * (0.9 + random() * 0.25))
    points.push(walker.up.clone())
  }
  return points
}
