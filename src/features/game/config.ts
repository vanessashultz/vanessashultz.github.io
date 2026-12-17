/** Tuning for the voyage. World units are arbitrary; in space the camera looks down -Z. */

/** Flying between planets. */
export const WARP = {
  /** Distance from the jump point to where the planet stops the ship. */
  length: 420,
  /** How far ahead of the camera the ship flies. */
  shipLead: 9,
  cruiseSpeed: 52,
  boostMultiplier: 1.8,
  /** The ship's reachable area around the flight axis. */
  bounds: { x: 5, y: 3 },
  /** Higher = the ship snaps to your aim faster. */
  steerResponse: 12,
  /** The camera trails the ship sideways for parallax; < 1 keeps it on screen. */
  cameraFollow: 0.6,
  cameraResponse: 4,
  /** Camera roll per unit of sideways velocity, for a sense of banking. */
  bankAmount: 0.012,
  /** Stardust you fly within this distance of is collected. */
  catchRadius: 1.3,
} as const

/** Exploring a planet's surface. */
export const SURFACE = {
  /** Seconds to fly across a planet (half its circumference): small worlds, quick trips. */
  crossingSeconds: 5,
  boostMultiplier: 1.7,
  /** While docked at an outpost, the ship drifts at this fraction of cruise. */
  dockedThrottle: 0.14,
  /** Radians per second at full turn. */
  turnRate: 2.4,
  /** How far the ship hovers above the ground, and where the chase camera sits. */
  shipAltitude: 0.7,
  /**
   * The chase camera, in planet radii: high and far enough back to see a good
   * part of the little world, so outposts are visible well before you reach them.
   */
  cameraHeight: 0.95,
  cameraBack: 1.15,
  /** The camera aims ahead of the ship and a little into the planet, in radii. */
  lookAhead: 0.55,
  lookDown: 0.2,
  /** Angular distance (radians) that docks at an outpost, and the larger one that leaves it. */
  dockAngle: 0.28,
  undockAngle: 0.42,
  /** A gentle pull toward an outpost you're already heading for. */
  assist: { angle: 0.6, range: 1.3, strength: 0.9 },
  /** Angular spacing between outposts as they're laid out around the planet. */
  outpostSpacing: 1.05,
} as const

/** Speed so that crossing a planet of `radius` takes `SURFACE.crossingSeconds`. */
export const surfaceSpeed = (radius: number) => (Math.PI * radius) / SURFACE.crossingSeconds

export const POINTS = {
  mote: 10,
  outpost: 100,
  /** Bonus for scanning every outpost on a planet. */
  survey: 300,
} as const
