/** Tuning for the voyage. World units are arbitrary; in space the camera looks down -Z. */

/** Flying between planets. */
/** Distance from the jump point to where the planet stops the ship. */
const WARP_LENGTH = 760

export const WARP = {
  length: WARP_LENGTH,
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
  /**
   * An orb ahead of you, roughly in line, is pulled into the ship: within this
   * sideways distance, once it's this close ahead.
   */
  magnet: { radius: 1.5, reach: 18 },
  /**
   * One golden orb per warp. When you get within `wake` of it, it races off
   * away, but slowly enough that it's catchable without perfect boost timing.
   */
  golden: {
    /** Partway down the warp, so there's a stretch to build a combo first. */
    startZ: -280,
    wake: 60,
    speed: 0.9,
    escapesAt: -WARP_LENGTH + 60,
    /** Sideways reach for catching it: roomier than plain stardust, since it's moving. */
    catchRadius: 5,
  },
} as const

/** Exploring a planet's surface. */
export const SURFACE = {
  /** Seconds to fly across a planet (half its circumference): small worlds, quick trips. */
  crossingSeconds: 5,
  boostMultiplier: 1.7,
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
  assist: { angle: 0.45, range: 1.1, strength: 0.4 },
  /**
   * Stardust on the surface: a few orbs per stretch between outposts, bowed off
   * the straight line (by `bow` radians) so catching them takes a curve.
   * Caught within `catchAngle` radians.
   */
  orbs: { perLeg: 3, bow: 0.17, catchAngle: 0.085, altitude: 0.95 },
  /** Angular spacing between outposts as they're laid out around the planet. */
  outpostSpacing: 1.3,
} as const

/** Speed so that crossing a planet of `radius` takes `SURFACE.crossingSeconds`. */
export const surfaceSpeed = (radius: number) => (Math.PI * radius) / SURFACE.crossingSeconds

export const POINTS = {
  mote: 25,
  /** The runaway golden orb in each warp. */
  golden: 250,
  outpost: 100,
  /** Bonus for scanning every outpost on a planet. */
  survey: 300,
} as const

/**
 * Catching stardust in a row builds a combo: every `step` orbs raises the
 * multiplier, up to `max`. Missing a warp orb resets it.
 */
export const COMBO = { step: 4, max: 4 } as const

/** The multiplier a streak of `streak` orbs has earned. */
export const comboMultiplier = (streak: number) =>
  Math.min(1 + Math.floor(streak / COMBO.step), COMBO.max)

/** How long the power-on banner plays, in ms. */
export const BANNER_MS = { outpost: 2600, surveyed: 3200 } as const
/** A beat of stillness between the banner leaving and the readout appearing, in ms. */
export const READOUT_GAP_MS = 120

/**
 * An outpost's points fly from its title into the score: they leave the title
 * after `delay`, take `flight` to arrive, and the score counts up over `count`.
 * In ms.
 */
export const POINTS_FLY = { delay: 1000, flight: 650, count: 550 } as const
