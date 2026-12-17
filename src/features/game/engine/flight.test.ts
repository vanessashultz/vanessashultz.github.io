import { describe, expect, it } from 'vitest'
import { WARP } from '../config'
import { createFlightState, damp, stepFlight, type FlightIntent } from './flight'

const cruise: FlightIntent = { aimX: 0, aimY: 0, boost: false, throttle: 1 }
/** Integer step counts: accumulating float time would add stray frames. */
const run = (seconds: number, step: (dt: number) => void, dt = 1 / 60) => {
  const steps = Math.round(seconds / dt)
  for (let i = 0; i < steps; i++) step(dt)
}

describe('damp', () => {
  it('is frame-rate independent', () => {
    let fast = 0
    let slow = 0
    run(1, (dt) => (fast = damp(fast, 10, 4, dt)), 1 / 120)
    run(1, (dt) => (slow = damp(slow, 10, 4, dt)), 1 / 30)
    expect(fast).toBeCloseTo(slow, 5)
  })
})

describe('stepFlight', () => {
  it('snaps to the aim quickly so steering feels direct', () => {
    const state = createFlightState()
    run(0.35, (dt) => stepFlight(state, { ...cruise, aimX: 1 }, dt))
    expect(state.x).toBeGreaterThan(WARP.bounds.x * 0.95)
  })

  it('lets the camera lag behind the ship for parallax', () => {
    const state = createFlightState()
    run(0.2, (dt) => stepFlight(state, { ...cruise, aimX: 1 }, dt))
    expect(state.cameraX).toBeLessThan(state.x * WARP.cameraFollow)
  })

  it('flies faster when boosting', () => {
    const normal = createFlightState()
    const boosted = createFlightState()
    run(2, (dt) => {
      stepFlight(normal, cruise, dt)
      stepFlight(boosted, { ...cruise, boost: true }, dt)
    })
    expect(boosted.z).toBeLessThan(normal.z)
  })

  it('banks into turns', () => {
    const state = createFlightState()
    stepFlight(state, { ...cruise, aimX: 1 }, 1 / 60)
    expect(state.roll).toBeLessThan(0)
  })
})
