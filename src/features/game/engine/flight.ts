import { WARP } from '../config'

/** Frame-rate independent exponential smoothing toward a target. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))

export interface FlightState {
  x: number
  y: number
  z: number
  speed: number
  throttle: number
  cameraX: number
  cameraY: number
  roll: number
}

export interface FlightIntent {
  /** Aim, normalised to -1..1 on each axis. */
  aimX: number
  aimY: number
  boost: boolean
  /** 1 to cruise, 0 to hold. */
  throttle: number
}

export const createFlightState = (): FlightState => ({
  x: 0,
  y: 0,
  z: 0,
  speed: 0,
  throttle: 0,
  cameraX: 0,
  cameraY: 0,
  roll: 0,
})

/** Advances the flight one frame. Mutates `state` in place: it runs every frame. */
export function stepFlight(state: FlightState, intent: FlightIntent, dt: number): void {
  const previousX = state.x
  state.x = damp(state.x, intent.aimX * WARP.bounds.x, WARP.steerResponse, dt)
  state.y = damp(state.y, intent.aimY * WARP.bounds.y, WARP.steerResponse, dt)

  const cruise = WARP.cruiseSpeed * (intent.boost ? WARP.boostMultiplier : 1)
  state.speed = damp(state.speed, cruise, 3, dt)
  state.throttle = damp(state.throttle, intent.throttle, 2.5, dt)
  state.z -= state.speed * state.throttle * dt

  state.cameraX = damp(state.cameraX, state.x * WARP.cameraFollow, WARP.cameraResponse, dt)
  state.cameraY = damp(state.cameraY, state.y * WARP.cameraFollow, WARP.cameraResponse, dt)
  const sidewaysVelocity = dt > 0 ? (state.x - previousX) / dt : 0
  state.roll = damp(state.roll, -sidewaysVelocity * WARP.bankAmount, 6, dt)
}
