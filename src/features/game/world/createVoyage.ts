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
} from 'three'
import { profile } from '@/content'
import { isCoarsePointer } from '@/shared/lib/media'
import { recordScore } from '../bestScore'
import { SURFACE, surfaceSpeed, WARP } from '../config'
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
import { layoutWarpLane, type MotePosition } from './layout'
import { loadModels, type ModelKit } from './models'
import { createNameFinale, NAME_WORLD_WIDTH, type NameFinale } from './nameFinale'
import { createOutposts, type Outposts } from './outposts'
import { createPlanet, SUN_DIRECTION, type Planet } from './planet'
import { createProps } from './props'
import { createShip } from './ship'
import { createStardust } from './stardust'
import { createStarfield } from './starfield'

const BASE_FOV = 62
const BOOST_FOV = 74
/** Seconds the arrival title holds before landing on its own. */
const ARRIVAL_HOLD = 2.8
const LANDING_SECONDS = 2.4
const LAUNCH_SECONDS = 1.9
/** Fraction of the screen width the finale's name should span. */
const NAME_SCREEN_FILL = 0.7
/** Where the finale's name hangs on the last leg. */
const FINALE_Z = -WARP.length * 0.7
/** The ship parks this many radii in front of a planet when it arrives. */
const ARRIVAL_DISTANCE = 4.2
const ARRIVAL_SHIP_DROP = 3.2

/** Total stardust in a voyage; the store needs it up front. */
export const STARDUST_TOTAL = Array.from(
  { length: planets.length + 1 },
  (_, leg) => layoutWarpLane(WARP.length, WARP.bounds, leg + 1).length,
).reduce((sum, count) => sum + count, 0)

/** The engine positions DOM overlays through this; React owns the elements. */
export interface AnchorSink {
  /** Pins element `id` (an outpost tag, or `hologram`) to a screen point. */
  place(id: string, x: number, y: number, visible: boolean): void
  /** Points the compass at the next outpost: radians, 0 = straight ahead, or null to hide. */
  compass(angle: number | null): void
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
  let world: World | undefined
  let finale: NameFinale | undefined

  void loadModels()
    .then((loaded) => {
      if (disposed) return
      kit = loaded
      ship.attachModel(loaded.ship())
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
  let lane: MotePosition[] = []
  let stardust: ReturnType<typeof createStardust> | undefined
  let nextMote = 0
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
    const props = createProps(spec, [start.up, ...positions], coarse ? 40 : 70)
    planet.surface.add(props.object)
    scene.add(planet.object)
    const created: World = {
      spec,
      planet,
      center: planet.object.position.clone(),
      start,
      positions,
      dispose() {
        scene.remove(planet.object)
        created.outposts?.dispose()
        props.dispose()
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
    lane = layoutWarpLane(WARP.length, WARP.bounds, index + 1)
    stardust = createStardust(lane)
    trackPoints(stardust.material)
    scene.add(stardust.object)
    nextMote = 0

    flight = createFlightState()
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
    let mote = lane[nextMote]
    while (mote && shipZ() <= mote.z) {
      if (Math.hypot(flight.x - mote.x, flight.y - mote.y) <= WARP.catchRadius) {
        stardust?.collect(nextMote)
        ship.pulse(0.6)
        actions.collectMote(store)
      }
      mote = lane[++nextMote]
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
    scripted = true
    phaseTime = 0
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
  const cameraUp = new Vector3(0, 1, 0)
  const shipPosition = new Vector3()
  const cameraGoal = new Vector3()
  const scratch = new Vector3()
  const fromCamera = { position: new Vector3(), quaternion: new Quaternion() }
  const fromShip = { position: new Vector3(), quaternion: new Quaternion() }
  const goalQuaternion = new Quaternion()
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

  function land() {
    const current = world
    if (!current || store.get().phase !== 'arrival' || !current.outposts) return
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
    actions.dock(
      store,
      spec.outposts[index]!.id,
      spec.outposts.map((o) => o.id),
    )
    ship.pulse(1.2)
  }

  function surfaceFrame(current: World, dt: number) {
    const state = store.get()
    const { spec } = current
    const boosting = input.boosting
    const reading = state.detailsId !== null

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
    const throttle = reading ? 0 : state.dockedId && !boosting ? SURFACE.dockedThrottle : 1
    speed = damp(speed, cruise * throttle, 2.5, dt)
    advance(pose, (speed * dt) / spec.radius)
    updateDocking(current)

    surfaceTargets(current)
    placeShipOnSurface()
    camera.position.x = damp(camera.position.x, cameraGoal.x, 6, dt)
    camera.position.y = damp(camera.position.y, cameraGoal.y, 6, dt)
    camera.position.z = damp(camera.position.z, cameraGoal.z, 6, dt)
    cameraUp.lerp(pose.up, 1 - Math.exp(-6 * dt)).normalize()
    camera.up.copy(cameraUp)
    camera.lookAt(lookTarget)
    setFov(boosting ? BOOST_FOV - 4 : BASE_FOV, dt)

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
    gsap.to(climb, {
      t: 1,
      duration: LAUNCH_SECONDS,
      ease: 'power2.in',
      onUpdate: () => {
        const t = climb.t
        shipPosition
          .copy(current.center)
          .addScaledVector(origin.up, radius + SURFACE.shipAltitude + t * radius * 1.6)
          .addScaledVector(origin.heading, t * radius * 0.8)
        ship.object.position.copy(shipPosition)
        ship.object.up.copy(origin.up)
        scratch
          .copy(origin.heading)
          .lerp(origin.up, Math.min(1, t * 1.4))
          .normalize()
        ship.object.lookAt(lookTarget.copy(shipPosition).sub(scratch))
        // The camera holds back and watches the ship climb away.
        camera.lookAt(shipPosition)
      },
      onComplete: () => beginWarp(store.get().planetIndex + 1),
    })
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
  const hologram = { x: 0, y: 0, primed: false }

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

  function updateOverlays(current: World | undefined, dt: number) {
    const state = store.get()
    const outposts = current?.outposts
    if (!current || !outposts) {
      anchors.place('hologram', 0, 0, false)
      return
    }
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

    const dockedIndex = outposts.sites.findIndex((s) => s.outpost.id === state.dockedId)
    const screen =
      dockedIndex === -1
        ? null
        : toScreen(outposts.hologramPosition(dockedIndex, anchorPoint), current)
    if (!screen) {
      hologram.primed = false
      anchors.place('hologram', hologram.x, hologram.y, false)
      return
    }
    // Keep the projection clear of the ship (centre-bottom) and on screen.
    screen.x = MathUtils.clamp(screen.x, canvas.clientWidth * 0.22, canvas.clientWidth * 0.78)
    screen.y = MathUtils.clamp(screen.y, canvas.clientHeight * 0.42, canvas.clientHeight * 0.5)
    // Smooth the anchor so text riding on a moving camera stays readable.
    if (!hologram.primed) Object.assign(hologram, { ...screen, primed: true })
    hologram.x = damp(hologram.x, screen.x, 8, dt)
    hologram.y = damp(hologram.y, screen.y, 8, dt)
    anchors.place('hologram', hologram.x, hologram.y, true)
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
              throttle: phaseTime < 0.4 ? 0 : 1,
            },
            dt,
          )
          checkStardust()
          if (current && shipZ() <= -WARP.length + 30) beginArrival()
          if (!current && flight.z <= FINALE_Z + 70) beginFinale()
        }
        warpCamera(dt, boosting)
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
    starfield.update(time, camera.position.z)
    stardust?.update(time)
    current?.planet.update(time, dt)
    current?.outposts?.update(time, state.dockedId, state.scanned)
    finale?.update(time)
    updateOverlays(current, dt)
    renderer.render(scene, camera)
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
      gsap.killTweensOf([flight, transition])
      world?.dispose()
      stardust?.dispose()
      starfield.dispose()
      ship.dispose()
      finale?.dispose()
      kit?.dispose()
      renderer.dispose()
    },
  }
}
