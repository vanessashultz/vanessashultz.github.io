import { gsap } from 'gsap'
import {
  AmbientLight,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
  type ShaderMaterial,
  type Texture,
} from 'three'
import { profile } from '@/content'
import { isCoarsePointer } from '@/shared/lib/media'
import { recordScore } from '../bestScore'
import { comboMultiplier, POINTS, SURFACE, surfaceSpeed, WARP } from '../config'
import { createFlightState, damp, stepFlight, type FlightState } from '../engine/flight'
import { createFlightInput, type FlightInput } from '../engine/input'
import { createLoop } from '../engine/loop'
import { QualityGovernor } from '../engine/quality'
import {
  advance,
  angularDistance,
  bearingTo,
  clonePose,
  createPose,
  layoutTrail,
  turn,
  type SurfacePose,
} from '../engine/sphere'
import { planets, type PlanetSpec } from '../planets'
import { actions, type GameStore } from '../store'
import { createGoldenOrb } from './goldenOrb'
import { layoutGoldenOrb, layoutSurfaceOrbs, layoutWarpLane, type MotePosition } from './layout'
import { loadModels, type ModelKit } from './models'
import { createGalaxy, loadGalaxy, type Galaxy } from './galaxy'
import { createNameFinale, NAME_WORLD_WIDTH, type NameFinale } from './nameFinale'
import { createOutposts, type Outposts } from './outposts'
import { createPlanet, SUN_DIRECTION, type Planet } from './planet'
import { createShip } from './ship'
import { createShipEnvironment } from './shipEnvironment'
import { createShipLights, type Bounce, type GlintSource } from './shipLights'
import { createStardust, MOTE_COLORS } from './stardust'
import { createStarfield } from './starfield'

/** The ship's own, brighter environment to reflect: it's nearly all metal. */
const SHIP_ENVIRONMENT = { sky: '#2c2250', brightness: 2.4, panelSize: 7 }
const BASE_FOV = 62
const BOOST_FOV = 74
/** Seconds the arrival title holds before landing on its own. */
const ARRIVAL_HOLD = 2.8
const LANDING_SECONDS = 2.4
const LAUNCH_SECONDS = 2.2
/** The lens widens this far as the ship climbs out, for a sense of speed. */
const LAUNCH_FOV = BOOST_FOV + 6
/** Seconds the camera and ship take to settle from the climb into warp flight. */
const REJOIN_SECONDS = 1.4
/** Seconds the ship holds before it starts cruising on a fresh warp. */
const START_HOLD = 0.4
/** Fraction of the screen width the finale's name should span. */
const NAME_SCREEN_FILL = 0.7
/** Where the finale's name hangs on the last leg. */
const FINALE_Z = -WARP.length * 0.7
/** The ship parks this many radii in front of a planet when it arrives. */
const ARRIVAL_DISTANCE = 4.2
const ARRIVAL_SHIP_DROP = 3.2
/** Surface stardust is seen from closer, so it's drawn smaller. */
const SURFACE_CRYSTAL = { crystal: 0.4, glow: 14 }
const GOLD = '#ffc94d'
/** The warp to the final planet has a galaxy collision playing out in the distance. */
const GALAXY_LEG = planets.length - 1
/**
 * The collision straddles the flight line, its discs turned edge-on to the ship,
 * so the warp flies straight through the merging galaxies.
 */
const GALAXY_PLACE = { z: -WARP.length * 0.65, scale: 22, tilt: Math.PI / 2 }

/** Total stardust in a voyage, in the warps and on the planets; the store needs it up front. */
export const STARDUST_TOTAL =
  Array.from(
    { length: planets.length + 1 },
    (_, leg) => layoutWarpLane(WARP.length, WARP.bounds, leg + 1).length,
  ).reduce((sum, count) => sum + count, 0) +
  planets.reduce((sum, planet) => sum + planet.outposts.length * SURFACE.orbs.perLeg, 0)

/** The engine positions DOM overlays through this; React owns the elements. */
export interface AnchorSink {
  /** Pins element `id` (an outpost's name tag) to a screen point. */
  place(id: string, x: number, y: number, visible: boolean): void
  /** Points the compass at the next outpost: radians, 0 = straight ahead, or null to hide. */
  compass(angle: number | null): void
  /** Shows a catch at a screen point. */
  burst(x: number, y: number, burst: Burst): void
}

export interface Burst {
  /** "+25", "+50 ×2"… */
  label: string
  color: string
  /** Set when this catch raised the combo: "Combo ×2". */
  levelUp?: string
}

export interface VoyageOptions {
  canvas: HTMLCanvasElement
  store: GameStore
  anchors: AnchorSink
}

export interface Voyage {
  input: FlightInput
  /** Skip the rest of the arrival and land now. */
  land(): void
  /** Leave the current planet for the next one. */
  launch(): void
  dispose(): void
}

/** A planet being visited, with everything placed on it. */
interface World {
  spec: PlanetSpec
  planet: Planet
  center: Vector3
  start: SurfacePose
  positions: Vector3[]
  outposts?: Outposts
  /** Stardust on the surface, as directions from the centre, and which are caught. */
  orbs: { directions: Vector3[]; caught: Set<number>; dust: ReturnType<typeof createStardust> }
  dispose(): void
}

const planetZ = (spec: PlanetSpec) => -WARP.length - spec.radius * ARRIVAL_DISTANCE

/**
 * Builds the scene and runs the voyage. React never touches anything in here:
 * it learns what happened through the store and renders the overlays.
 */
export function createVoyage({ canvas, store, anchors }: VoyageOptions): Voyage {
  const coarse = isCoarsePointer()
  const governor = new QualityGovernor(Math.min(window.devicePixelRatio, coarse ? 1 : 1.5))

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x000000, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(BASE_FOV, 1, 0.1, 1200)
  /** A stand-in camera for working out where the real one should end up. */
  const probe = new PerspectiveCamera()
  const sun = new DirectionalLight('#fff4ec', 2.2)
  sun.position.copy(SUN_DIRECTION).multiplyScalar(100)
  scene.add(sun, new AmbientLight('#b9b0ff', 0.9))

  const starfield = createStarfield(coarse ? 1600 : 3200)
  const ship = createShip()
  scene.add(starfield.object, ship.object, ship.glow)
  const shipLights = createShipLights(ship.object)

  const pointMaterials: ShaderMaterial[] = [starfield.material, ...ship.materials]
  const applyPixelRatio = (dpr: number) => {
    renderer.setPixelRatio(dpr)
    for (const material of pointMaterials) material.uniforms.uPixelRatio!.value = dpr
  }
  applyPixelRatio(governor.dpr)
  const trackPoints = (material: ShaderMaterial) => {
    material.uniforms.uPixelRatio!.value = governor.dpr
    pointMaterials.push(material)
  }
  const untrackPoints = (material: ShaderMaterial) => {
    pointMaterials.splice(pointMaterials.indexOf(material), 1)
  }

  let disposed = false
  let kit: ModelKit | undefined
  let environment: Texture | undefined
  let shipEnvironment: Texture | undefined
  let world: World | undefined
  let finale: NameFinale | undefined

  void loadModels()
    .then((loaded) => {
      if (disposed) return
      kit = loaded
      environment = createShipEnvironment(renderer)
      shipEnvironment = createShipEnvironment(renderer, SHIP_ENVIRONMENT)
      const model = loaded.ship()
      ship.attachModel(model, shipEnvironment)
      shipLights.attach(model)
      if (world && !world.outposts) attachOutposts(world)
    })
    .catch((error: unknown) => console.error('Voyage models failed to load', error))

  void createNameFinale(profile.name).then((created) => {
    if (disposed) return created.dispose()
    finale = created
    finale.object.position.set(0, 0, FINALE_Z)
    trackPoints(created.material)
    scene.add(created.object)
  })

  const input = createFlightInput(canvas)

  // ------------------------------------------------------------------ warp --
  let flight: FlightState = createFlightState()
  /** Seconds the ship holds still before cruising: only at the very start of the voyage. */
  let throttleHold = START_HOLD
  let lane: MotePosition[] = []
  let stardust: ReturnType<typeof createStardust> | undefined
  let nextMote = 0
  /** Orbs already pulled in this warp. */
  const caught = new Set<number>()
  /** This warp's runaway golden orb. */
  let golden: ReturnType<typeof createGoldenOrb> | undefined
  const goldenAt = { x: 0, y: 0, z: 0 }
  /** Where it started: it weaves around this line, which the chase stardust follows. */
  const goldenLine = { x: 0, y: 0 }
  let chaseTime = 0
  let galaxy: Galaxy | undefined
  /** Counts warps, so a galaxy that finishes loading late knows whether it's still wanted. */
  let warpCount = 0
  /** True while a GSAP tween drives the ship and camera instead of the player. */
  let scripted = false
  let phaseTime = 0

  const shipZ = () => flight.z - WARP.shipLead

  function attachOutposts(target: World) {
    if (!kit) return
    target.outposts = createOutposts(target.spec, kit, target.positions)
    target.planet.surface.add(target.outposts.object)
  }

  function buildWorld(spec: PlanetSpec, index: number): World {
    const planet = createPlanet(spec)
    planet.object.position.set(0, 0, planetZ(spec))
    const start = createPose(new Vector3(0, 0, 1), new Vector3(0, 1, 0))
    const positions = layoutTrail(spec.outposts.length, start, SURFACE.outpostSpacing, index + 7)
    const directions = layoutSurfaceOrbs(start.up, positions, index + 7)
    const dust = createStardust(
      directions.map((d) => d.clone().multiplyScalar(spec.radius + SURFACE.orbs.altitude)),
      { ...SURFACE_CRYSTAL, space: planet.surface, environment },
    )
    trackPoints(dust.material)
    planet.surface.add(dust.object)
    scene.add(planet.object)
    const created: World = {
      spec,
      planet,
      center: planet.object.position.clone(),
      start,
      positions,
      orbs: { directions, caught: new Set(), dust },
      dispose() {
        scene.remove(planet.object)
        untrackPoints(dust.material)
        dust.dispose()
        created.outposts?.dispose()
        planet.dispose()
      },
    }
    attachOutposts(created)
    return created
  }

  /** Starts the jump toward planet `index`, or toward the finale after the last one. */
  function beginWarp(index: number) {
    world?.dispose()
    world = undefined
    if (stardust) {
      scene.remove(stardust.object)
      untrackPoints(stardust.material)
      stardust.dispose()
    }
    // No golden orb on the last leg: the finale has the stage.
    const goldenStart =
      index < planets.length
        ? { ...layoutGoldenOrb(WARP.bounds, index + 1), z: WARP.golden.startZ }
        : undefined
    lane = layoutWarpLane(WARP.length, WARP.bounds, index + 1, goldenStart)
    stardust = createStardust(lane, { environment })
    trackPoints(stardust.material)
    scene.add(stardust.object)
    nextMote = 0
    caught.clear()

    removeGalaxy()
    const warp = ++warpCount
    if (index === GALAXY_LEG) {
      loadGalaxy()
        .then((data) => {
          if (disposed || warp !== warpCount) return
          galaxy = createGalaxy(data)
          galaxy.object.position.set(0, 0, GALAXY_PLACE.z)
          galaxy.object.scale.setScalar(GALAXY_PLACE.scale)
          galaxy.object.rotation.x = GALAXY_PLACE.tilt
          trackPoints(galaxy.material)
          scene.add(galaxy.object)
        })
        // Scenery only: the voyage carries on without it.
        .catch((error: unknown) => console.error(error))
    }

    if (golden) {
      scene.remove(golden.object)
      untrackPoints(golden.material)
      golden.dispose()
      golden = undefined
    }
    if (goldenStart) {
      golden = createGoldenOrb()
      trackPoints(golden.material)
      scene.add(golden.object)
      Object.assign(goldenAt, goldenStart)
      Object.assign(goldenLine, goldenStart)
      chaseTime = 0
      golden.moveTo(goldenAt.x, goldenAt.y, goldenAt.z, 0)
    }

    flight = createFlightState()
    throttleHold = START_HOLD
    camera.up.set(0, 1, 0)
    ship.resetTrail()
    scripted = false
    phaseTime = 0
    const spec = planets[index]
    if (spec) world = buildWorld(spec, index)
    actions.warpTo(store, index)
  }

  /** Every mote the ship has flown past is either collected or gone. */
  function checkStardust() {
    const z = shipZ()
    // Orbs the ship has passed are gone for good, and an uncaught one ends the combo.
    while (lane[nextMote] && lane[nextMote]!.z > z + 1) {
      if (!caught.has(nextMote)) actions.missMote(store)
      nextMote++
    }
    // Ahead and roughly in line: the magnet pulls it in.
    for (let i = nextMote; i < lane.length; i++) {
      const mote = lane[i]!
      if (z - mote.z > WARP.magnet.reach) break
      if (caught.has(i)) continue
      if (Math.hypot(flight.x - mote.x, flight.y - mote.y) <= WARP.magnet.radius) {
        caught.add(i)
        stardust?.collect(i, ship.object.position)
        scoreCatch(MOTE_COLORS[i % MOTE_COLORS.length]!)
      }
    }
  }
  /** Scores a caught orb and shows it: its points pop off the ship, and a new combo level gets called out. */
  function scoreCatch(color: string) {
    const { streak, score } = store.get()
    actions.collectMote(store)
    const gained = store.get().score - score
    const multiplier = comboMultiplier(streak)
    const next = comboMultiplier(streak + 1)
    ship.pulse(next > multiplier ? 1.6 : 1)
    shipLights.flash(color)
    showBurst({
      label: multiplier > 1 ? `+${gained} ×${multiplier}` : `+${gained}`,
      color,
      levelUp: next > multiplier ? `Combo ×${next}` : undefined,
    })
  }

  function showBurst(burst: Burst) {
    projected.copy(ship.object.position).project(camera)
    if (projected.z > 1) return
    anchors.burst(
      ((projected.x + 1) / 2) * canvas.clientWidth,
      ((1 - projected.y) / 2) * canvas.clientHeight,
      burst,
    )
  }

  /**
   * The golden orb waits until you're close, then flees at a pace the ship can
   * catch even without a boost. Steering close or boosting makes it easier.
   */
  function checkGolden(dt: number) {
    const status = store.get().golden
    if (!golden || status === 'caught' || status === 'escaped') return
    const z = shipZ()
    if (status === 'waiting' && goldenAt.z - z > -WARP.golden.wake) {
      actions.setGolden(store, 'fleeing')
    }
    if (store.get().golden === 'fleeing') {
      const velocity = WARP.cruiseSpeed * WARP.golden.speed
      goldenAt.z -= velocity * dt
      // A lazy weave around its line, so it isn't a sitting duck.
      chaseTime += dt
      goldenAt.x = goldenLine.x + Math.sin(chaseTime * 1.6) * 0.6
      goldenAt.y = goldenLine.y + Math.sin(chaseTime * 1.1) * 0.3
      golden.moveTo(goldenAt.x, goldenAt.y, goldenAt.z, velocity)
      if (goldenAt.z < WARP.golden.escapesAt) {
        actions.setGolden(store, 'escaped')
        golden.escape()
        return
      }
    }
    const ahead = z - goldenAt.z
    if (ahead < -2) {
      // You overtook it without catching it.
      actions.setGolden(store, 'escaped')
      golden.escape()
      return
    }
    const inLine =
      Math.hypot(flight.x - goldenAt.x, flight.y - goldenAt.y) <= WARP.golden.catchRadius
    if (ahead <= WARP.magnet.reach && inLine) {
      golden.collect(ship.object.position)
      ship.pulse(2)
      kick = 0.8
      actions.catchGolden(store)
      shipLights.flash(GOLD)
      showBurst({ label: `+${POINTS.golden}`, color: GOLD })
    }
  }

  /** Stardust on a planet: fly over an orb to catch it. Missing these never costs a combo. */
  function checkSurfaceOrbs(current: World) {
    const { directions, caught: taken, dust } = current.orbs
    for (const [i, direction] of directions.entries()) {
      if (taken.has(i) || angularDistance(pose.up, direction) > SURFACE.orbs.catchAngle) continue
      taken.add(i)
      dust.collect(i, ship.object.position)
      scoreCatch(MOTE_COLORS[i % MOTE_COLORS.length]!)
    }
  }

  const lookTarget = new Vector3()

  function setFov(target: number, dt: number) {
    const fov = damp(camera.fov, target, 4, dt)
    if (Math.abs(fov - camera.fov) < 0.01) return
    camera.fov = fov
    camera.updateProjectionMatrix()
  }

  function warpCamera(dt: number, boosting: boolean) {
    setFov(boosting ? BOOST_FOV : BASE_FOV, dt)
    camera.position.set(flight.cameraX, flight.cameraY, flight.z)
    lookTarget.set(
      flight.cameraX + (flight.x - flight.cameraX) * 0.6,
      flight.cameraY + (flight.y - flight.cameraY) * 0.6,
      flight.z - 40,
    )
    camera.lookAt(lookTarget)
    camera.rotateZ(flight.roll)

    ship.object.position.set(flight.x, flight.y, shipZ())
    ship.object.rotation.set(-flight.y * 0.04, -flight.x * 0.03, flight.roll * 6)
  }

  // --------------------------------------------------------------- arrival --
  function beginArrival() {
    if (store.get().golden === 'fleeing') {
      actions.setGolden(store, 'escaped')
      golden?.escape()
    }
    scripted = true
    phaseTime = 0
    kick = 0
    actions.setPhase(store, 'arrival')
    gsap.to(flight, {
      z: -WARP.length + WARP.shipLead,
      x: 0,
      // Park below the planet so the ship frames it instead of covering it.
      y: -ARRIVAL_SHIP_DROP,
      cameraX: 0,
      cameraY: 0,
      roll: 0,
      duration: 1.8,
      ease: 'power3.out',
    })
  }

  // ------------------------------------------------------- landing / surface --
  let pose: SurfacePose = createPose(new Vector3(0, 0, 1), new Vector3(0, 1, 0))
  let speed = 0
  let banking = 0
  /** Camera shake and FOV punch from an ignition; decays to 0. */
  let kick = 0
  const cameraUp = new Vector3(0, 1, 0)
  const shipPosition = new Vector3()
  const cameraGoal = new Vector3()
  const scratch = new Vector3()
  const fromCamera = { position: new Vector3(), quaternion: new Quaternion() }
  const fromShip = { position: new Vector3(), quaternion: new Quaternion() }
  const goalQuaternion = new Quaternion()
  const scratchQuaternion = new Quaternion()
  const transition = { t: 0 }

  /** Where the ship and chase camera belong for the current pose. */
  function surfaceTargets(current: World) {
    const { center } = current
    const { radius } = current.spec
    shipPosition.copy(center).addScaledVector(pose.up, radius + SURFACE.shipAltitude)
    cameraGoal
      .copy(center)
      .addScaledVector(pose.up, radius * (1 + SURFACE.cameraHeight))
      .addScaledVector(pose.heading, -radius * SURFACE.cameraBack)
    lookTarget
      .copy(shipPosition)
      .addScaledVector(pose.heading, radius * SURFACE.lookAhead)
      .addScaledVector(pose.up, -radius * SURFACE.lookDown)
  }

  function placeShipOnSurface() {
    ship.object.position.copy(shipPosition)
    ship.object.up.copy(pose.up)
    // Object3D.lookAt aims +Z; the model's nose is -Z, so look away from the heading.
    ship.object.lookAt(scratch.copy(shipPosition).sub(pose.heading))
    ship.object.rotateZ(banking * 0.45)
  }

  function removeGalaxy() {
    if (!galaxy) return
    scene.remove(galaxy.object)
    untrackPoints(galaxy.material)
    galaxy.dispose()
    galaxy = undefined
  }

  /** Plays the collision as the ship flies through it: merged by the time it arrives. */
  function updateGalaxy(time: number) {
    galaxy?.update(-flight.z / WARP.length, time)
  }

  function land() {
    const current = world
    if (!current || store.get().phase !== 'arrival' || !current.outposts) return
    // Fetch the galaxy while the player explores, ready for the warp that shows it.
    if (store.get().planetIndex === GALAXY_LEG - 1) loadGalaxy().catch(() => {})
    scripted = true
    actions.setPhase(store, 'landing')
    pose = clonePose(current.start)
    fromCamera.position.copy(camera.position)
    fromCamera.quaternion.copy(camera.quaternion)
    fromShip.position.copy(ship.object.position)
    fromShip.quaternion.copy(ship.object.quaternion)
    transition.t = 0
    gsap.to(transition, {
      t: 1,
      duration: LANDING_SECONDS,
      ease: 'power2.inOut',
      onComplete: () => {
        scripted = false
        speed = surfaceSpeed(current.spec.radius) * 0.5
        cameraUp.copy(pose.up)
        removeGalaxy()
        actions.setPhase(store, 'surface')
      },
    })
  }

  /** Blends ship and camera from where they were to their surface positions. */
  function landingFrame(current: World) {
    surfaceTargets(current)
    const t = transition.t
    probe.position.copy(cameraGoal)
    probe.up.copy(pose.up)
    probe.lookAt(lookTarget)
    camera.position.lerpVectors(fromCamera.position, cameraGoal, t)
    camera.quaternion.slerpQuaternions(fromCamera.quaternion, probe.quaternion, t)

    placeShipOnSurface()
    goalQuaternion.copy(ship.object.quaternion)
    ship.object.position.lerpVectors(fromShip.position, shipPosition, t)
    // Arc down onto the surface instead of sliding through the planet.
    ship.object.position.addScaledVector(pose.up, Math.sin(t * Math.PI) * 2)
    ship.object.quaternion.slerpQuaternions(fromShip.quaternion, goalQuaternion, t)
  }

  /** The closest outpost not yet scanned on this planet. */
  function nextUnscanned(current: World) {
    const { scanned } = store.get()
    let best: { index: number; distance: number } | null = null
    for (const [index, position] of current.positions.entries()) {
      if (scanned.includes(current.spec.outposts[index]!.id)) continue
      const distance = angularDistance(pose.up, position)
      if (!best || distance < best.distance) best = { index, distance }
    }
    return best
  }

  function updateDocking(current: World) {
    const { spec, positions } = current
    const { dockedId } = store.get()
    if (dockedId) {
      const index = spec.outposts.findIndex((o) => o.id === dockedId)
      // Hysteresis: leaving takes more distance than arriving, so it never flickers.
      if (angularDistance(pose.up, positions[index]!) > SURFACE.undockAngle) actions.undock(store)
      return
    }
    const index = positions.findIndex((p) => angularDistance(pose.up, p) < SURFACE.dockAngle)
    if (index === -1) return
    const before = store.get().ignition
    actions.dock(
      store,
      spec.outposts[index]!.id,
      spec.outposts.map((o) => o.id),
    )
    // A first visit is celebrated by `reactToIgnition`; a revisit just blips.
    if (store.get().ignition === before) ship.pulse(0.8)
  }

  let lastIgnitionId = 0
  /** Powers an outpost on when it's first reached, and lights up the planet when it's surveyed. */
  function reactToIgnition(current: World) {
    const { ignition } = store.get()
    if (!ignition || ignition.id === lastIgnitionId) return
    lastIgnitionId = ignition.id
    const index = current.spec.outposts.findIndex((o) => o.id === ignition.outpostId)
    if (ignition.kind === 'outpost') {
      current.outposts?.ignite(index)
      kick = 1
      ship.pulse(2)
    } else {
      current.outposts?.celebrate(index)
      kick = 1.5
      ship.pulse(2.5)
    }
  }

  function surfaceFrame(current: World, dt: number) {
    const state = store.get()
    const { spec } = current
    const boosting = input.boosting
    // The game pauses while an outpost's readout (or its full details) is open.
    const reading = state.readingId !== null || state.detailsId !== null

    // Steering: the player's turn plus a gentle pull toward an outpost already ahead.
    let steer = -MathUtils.clamp(input.turn, -1, 1)
    if (Math.abs(steer) < 0.06) steer = 0
    const target = nextUnscanned(current)
    if (target && state.dockedId === null && target.distance < SURFACE.assist.range) {
      const bearing = bearingTo(pose, current.positions[target.index]!)
      if (Math.abs(bearing) < SURFACE.assist.angle) {
        steer += bearing * SURFACE.assist.strength * (1 - target.distance / SURFACE.assist.range)
      }
    }
    steer = MathUtils.clamp(steer, -1, 1)
    if (!reading) turn(pose, steer * SURFACE.turnRate * dt)
    banking = damp(banking, reading ? 0 : steer, 5, dt)

    const cruise = surfaceSpeed(spec.radius) * (boosting ? SURFACE.boostMultiplier : 1)
    // Touch down and stop dead while a readout is open (a fifth of a second of
    // braking, no drift); ease back up to speed when you continue.
    speed = reading ? damp(speed, 0, 18, dt) : damp(speed, cruise, 2.5, dt)
    if (reading && speed < 0.02) speed = 0
    advance(pose, (speed * dt) / spec.radius)
    updateDocking(current)
    reactToIgnition(current)
    if (!reading) checkSurfaceOrbs(current)

    surfaceTargets(current)
    placeShipOnSurface()
    camera.position.x = damp(camera.position.x, cameraGoal.x, 6, dt)
    camera.position.y = damp(camera.position.y, cameraGoal.y, 6, dt)
    camera.position.z = damp(camera.position.z, cameraGoal.z, 6, dt)
    cameraUp.lerp(pose.up, 1 - Math.exp(-6 * dt)).normalize()
    camera.up.copy(cameraUp)
    if (kick > 0.001) {
      // A short, decaying rumble along the planet's surface plus a lens punch.
      const amount = kick * kick * spec.radius * 0.012
      camera.position.addScaledVector(pose.up, Math.sin(phaseTime * 47) * amount)
      camera.position.addScaledVector(pose.heading, Math.cos(phaseTime * 39) * amount)
      kick *= Math.exp(-3.2 * dt)
    }
    camera.lookAt(lookTarget)
    setFov((boosting ? BOOST_FOV - 4 : BASE_FOV) + kick * 7, dt)

    anchors.compass(
      target && !store.get().dockedId ? bearingTo(pose, current.positions[target.index]!) : null,
    )
  }

  // ---------------------------------------------------------------- launch --
  function launch() {
    const current = world
    if (!current || store.get().phase !== 'surface') return
    scripted = true
    actions.undock(store)
    actions.closeDetails(store)
    actions.setPhase(store, 'launch')
    anchors.compass(null)
    const climb = { t: 0 }
    const origin = clonePose(pose)
    const { radius } = current.spec
    const startCamera = camera.position.clone()
    const startFov = camera.fov
    const heading = new Vector3()
    const chaseUp = new Vector3()
    gsap.to(climb, {
      t: 1,
      duration: LAUNCH_SECONDS,
      ease: 'power2.in',
      onUpdate: () => {
        const t = climb.t
        // Climb up and away, turning from skimming the ground to pointing at the sky.
        const pitch = MathUtils.smoothstep(t, 0, 0.7)
        shipPosition
          .copy(current.center)
          .addScaledVector(origin.up, radius + SURFACE.shipAltitude + t * radius * 1.6)
          .addScaledVector(origin.heading, t * radius * 0.8)
        heading.copy(origin.heading).lerp(origin.up, pitch).normalize()
        chaseUp.copy(origin.up).lerp(scratch.copy(origin.heading).negate(), pitch).normalize()
        ship.object.position.copy(shipPosition)
        ship.object.up.copy(chaseUp)
        ship.object.lookAt(lookTarget.copy(shipPosition).sub(heading))

        // The camera chases: it falls in behind and above the ship and looks where
        // it's going, so the planet drops out of view below before the jump to warp.
        // Above, not straight behind: the engine trail would stream into the lens.
        const follow = MathUtils.smoothstep(t, 0, 0.85)
        cameraGoal
          .copy(shipPosition)
          .addScaledVector(heading, -radius * 0.5)
          .addScaledVector(chaseUp, radius * 0.22)
        camera.position.lerpVectors(startCamera, cameraGoal, follow)
        camera.up.copy(chaseUp)
        camera.lookAt(lookTarget.copy(shipPosition).addScaledVector(heading, radius * follow))
        camera.fov = MathUtils.lerp(startFov, LAUNCH_FOV, t * t)
        camera.updateProjectionMatrix()
      },
      onComplete: () => {
        rememberForRejoin()
        beginWarp(store.get().planetIndex + 1)
        rejoinFrom()
      },
    })
  }

  // ---------------------------------------------------------------- rejoin --
  // Warp flight restarts at the lane's origin, so the camera and ship would jump.
  // Instead they keep how they looked at the end of the climb and blend into
  // warp flight over REJOIN_SECONDS; the starfield carries on unbroken too.
  const rejoin = { t: 1 }
  const rejoinCamera = new Quaternion()
  const rejoinShipOffset = new Vector3()
  const rejoinShipTurn = new Quaternion()
  const warpQuaternion = new Quaternion()
  const warpShipPosition = new Vector3()
  const warpShipQuaternion = new Quaternion()
  /** Added to the camera's z for the starfield, so stars don't jump when the lane restarts. */
  let starShift = 0
  let lastCameraZ = 0

  function rememberForRejoin() {
    camera.updateMatrixWorld()
    rejoinCamera.copy(camera.quaternion)
    // The ship as the camera sees it: an offset and a turn in the camera's own frame.
    rejoinShipOffset
      .copy(ship.object.position)
      .sub(camera.position)
      .applyQuaternion(scratchQuaternion.copy(camera.quaternion).invert())
    rejoinShipTurn.copy(scratchQuaternion).multiply(ship.object.quaternion)
    lastCameraZ = camera.position.z
  }

  function rejoinFrom() {
    // Leave the planet already at cruise: no stall between the climb and the warp.
    flight.speed = WARP.cruiseSpeed
    flight.throttle = 1
    throttleHold = 0
    starShift += lastCameraZ - flight.z
    rejoin.t = 0
    gsap.to(rejoin, { t: 1, duration: REJOIN_SECONDS, ease: 'power2.inOut' })
  }

  /** Blends the warp camera and ship from how the climb left them. Call after warpCamera. */
  function rejoinFrame() {
    if (rejoin.t >= 1) return
    const t = rejoin.t
    warpQuaternion.copy(camera.quaternion)
    warpShipPosition.copy(ship.object.position)
    warpShipQuaternion.copy(ship.object.quaternion)
    camera.quaternion.slerpQuaternions(rejoinCamera, warpQuaternion, t)
    scratch.copy(rejoinShipOffset).applyQuaternion(camera.quaternion).add(camera.position)
    ship.object.position.lerpVectors(scratch, warpShipPosition, t)
    scratchQuaternion.copy(camera.quaternion).multiply(rejoinShipTurn)
    ship.object.quaternion.slerpQuaternions(scratchQuaternion, warpShipQuaternion, t)
  }

  // ---------------------------------------------------------------- finale --
  function beginFinale() {
    actions.startFinale(store)
    scripted = true
    // Back off just far enough for the name to span NAME_SCREEN_FILL of the width.
    const halfFovTan = Math.tan(MathUtils.degToRad(BASE_FOV / 2))
    const viewDistance = NAME_WORLD_WIDTH / 2 / (NAME_SCREEN_FILL * halfFovTan * camera.aspect)
    gsap.to(flight, {
      z: FINALE_Z + viewDistance,
      x: 0,
      y: 0,
      cameraX: 0,
      cameraY: 0,
      roll: 0,
      duration: 2.6,
      ease: 'expo.out',
    })
    ship.fadeOut()
    void finale?.play().then(() => actions.nameFormed(store, recordScore(store.get().score)))
  }

  // --------------------------------------------------------------- overlays --
  const projected = new Vector3()
  const anchorPoint = new Vector3()
  const ray = new Vector3()

  /** CSS pixels for a world point; null when it's behind the camera or the planet. */
  function toScreen(point: Vector3, current: World): { x: number; y: number } | null {
    ray.copy(point).sub(camera.position)
    const length = ray.length()
    ray.divideScalar(length)
    const along = MathUtils.clamp(
      scratch.copy(current.center).sub(camera.position).dot(ray),
      0,
      length,
    )
    const closest = scratch.copy(camera.position).addScaledVector(ray, along)
    if (along < length - 0.5 && closest.distanceTo(current.center) < current.spec.radius * 0.99) {
      return null
    }
    projected.copy(point).project(camera)
    if (projected.z > 1) return null
    return {
      x: ((projected.x + 1) / 2) * canvas.clientWidth,
      y: ((1 - projected.y) / 2) * canvas.clientHeight,
    }
  }

  function updateOverlays(current: World | undefined) {
    const state = store.get()
    const outposts = current?.outposts
    if (!current || !outposts) return
    const onSurface = state.phase === 'surface'
    outposts.sites.forEach(({ outpost }, index) => {
      const screen = onSurface ? toScreen(outposts.tagPosition(index, anchorPoint), current) : null
      anchors.place(
        outpost.id,
        screen?.x ?? 0,
        screen?.y ?? 0,
        screen !== null && outpost.id !== state.dockedId,
      )
    })
  }

  // ----------------------------------------------------------------- frame --
  const frame = (dt: number, time: number, frameMs: number) => {
    const nextDpr = governor.sample(frameMs)
    if (nextDpr !== null) applyPixelRatio(nextDpr)

    input.update(dt)
    phaseTime += dt
    const state = store.get()
    const current = world

    switch (state.phase) {
      case 'warp': {
        const boosting = input.boosting
        if (!scripted) {
          stepFlight(
            flight,
            {
              aimX: input.target.x,
              aimY: input.target.y,
              boost: boosting,
              throttle: phaseTime < throttleHold ? 0 : 1,
            },
            dt,
          )
          checkStardust()
          checkGolden(dt)
          if (current && shipZ() <= -WARP.length + 30) beginArrival()
          if (!current && flight.z <= FINALE_Z + 70) beginFinale()
        }
        warpCamera(dt, boosting)
        rejoinFrame()
        break
      }
      case 'arrival':
        warpCamera(dt, false)
        if (phaseTime > ARRIVAL_HOLD) land()
        break
      case 'landing':
        if (current) landingFrame(current)
        break
      case 'surface':
        if (current) surfaceFrame(current, dt)
        break
      case 'launch':
        break
      case 'finale':
        warpCamera(dt, false)
        break
    }

    ship.update(time)
    shipLights.update(
      dt,
      glints,
      gatherGlints(state.phase, current),
      planetGlow(state.phase, current),
    )
    starfield.update(time, camera.position.z + starShift)
    stardust?.update(time)
    golden?.update(time)
    updateGalaxy(time)
    current?.orbs.dust.update(time)
    current?.planet.update(time, dt)
    current?.outposts?.update(time, state.dockedId, state.scanned)
    finale?.update(time)
    updateOverlays(current)
    renderer.render(scene, camera)
  }

  // ------------------------------------------------------ hull reflections --
  /** Reused every frame: the crystals near enough to light the hull. */
  const glints: GlintSource[] = Array.from({ length: 16 }, () => ({ x: 0, y: 0, z: 0, color: '' }))
  const bounce: Bounce = { toward: new Vector3(), color: '', strength: 0 }
  const orbPosition = new Vector3()

  function gatherGlints(phase: string, current: World | undefined) {
    let count = 0
    const add = (x: number, y: number, z: number, color: string) => {
      const glint = glints[count]
      if (!glint) return
      Object.assign(glint, { x, y, z, color })
      count++
    }
    if (phase === 'warp') {
      const z = shipZ()
      for (let i = nextMote; i < lane.length; i++) {
        const mote = lane[i]!
        if (z - mote.z > 12) break
        if (!caught.has(i)) add(mote.x, mote.y, mote.z, MOTE_COLORS[i % MOTE_COLORS.length]!)
      }
    } else if (current && phase === 'surface') {
      const { directions, caught: taken } = current.orbs
      const height = current.spec.radius + SURFACE.orbs.altitude
      for (const [i, direction] of directions.entries()) {
        // Only the few near the ship are worth measuring properly.
        if (taken.has(i) || angularDistance(pose.up, direction) > 0.9) continue
        orbPosition.copy(current.center).addScaledVector(direction, height)
        add(orbPosition.x, orbPosition.y, orbPosition.z, MOTE_COLORS[i % MOTE_COLORS.length]!)
      }
    }
    return count
  }

  /** A planet close by washes the side of the hull that faces it in its glow. */
  function planetGlow(phase: string, current: World | undefined): Bounce | null {
    if (!current || phase === 'finale') return null
    bounce.color = current.spec.surface.atmosphere
    if (phase === 'surface' || phase === 'landing') {
      // Down on the surface, the glow comes up from the ground.
      bounce.toward.copy(current.center).sub(ship.object.position).normalize()
      bounce.strength = 1
      return bounce
    }
    bounce.toward.copy(current.center).sub(ship.object.position)
    const gap = bounce.toward.length() - current.spec.radius
    bounce.toward.normalize()
    // Builds as the planet looms, from a few hundred units out.
    bounce.strength = MathUtils.clamp(1 - gap / 260, 0, 1) ** 2
    return bounce
  }

  const resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) return
    const { width, height } = entry.contentRect
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(height, 1)
    camera.updateProjectionMatrix()
  })
  resizeObserver.observe(canvas)

  beginWarp(0)
  const loop = createLoop(frame)
  loop.start()

  return {
    input,
    land,
    launch,
    dispose() {
      disposed = true
      loop.dispose()
      resizeObserver.disconnect()
      input.dispose()
      gsap.killTweensOf([flight, transition, rejoin])
      world?.dispose()
      stardust?.dispose()
      golden?.dispose()
      galaxy?.dispose()
      starfield.dispose()
      ship.dispose()
      shipLights.dispose()
      finale?.dispose()
      kit?.dispose()
      environment?.dispose()
      shipEnvironment?.dispose()
      renderer.dispose()
    },
  }
}
