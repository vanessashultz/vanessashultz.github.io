import { Group, Vector3, type Object3D } from 'three'
import { createComet } from './comet'

/** Where the engines sit, in the ship's local space (the nose points down -Z). */
const ENGINE_OFFSET = new Vector3(0, 0, 0.8)
const MODEL_SCALE = 0.9

/**
 * The player's ship. Until the model kit arrives it's just the engine glow,
 * which looks like a comet: the voyage can start before the models load.
 */
export function createShip() {
  const root = new Group()
  const engine = createComet(0.45)
  const engineWorld = new Vector3()
  let model: Object3D | undefined

  return {
    object: root,
    /** The engine glow lives in world space so its trail stays behind as the ship moves. */
    glow: engine.object,
    materials: engine.materials,

    attachModel(object: Object3D) {
      model = object
      model.scale.setScalar(MODEL_SCALE)
      root.add(model)
    },

    setVisible(visible: boolean) {
      root.visible = visible
      engine.object.visible = visible
    },

    /** Call after positioning `object` each frame. */
    update(time: number) {
      root.updateMatrixWorld()
      engineWorld.copy(ENGINE_OFFSET).multiplyScalar(model ? MODEL_SCALE : 0)
      root.localToWorld(engineWorld)
      engine.update(engineWorld.x, engineWorld.y, engineWorld.z, time)
    },

    pulse: engine.pulse,
    fadeOut() {
      engine.fadeOut()
      if (model) model.visible = false
    },
    resetTrail: engine.reset,

    dispose() {
      engine.dispose()
    },
  }
}
