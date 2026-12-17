import {
  Group,
  Mesh,
  type MeshStandardMaterial,
  PointLight,
  Vector3,
  type Object3D,
  type Texture,
} from 'three'
import { createComet } from './comet'

/** Where the engines sit, in the ship's local space (the nose points down -Z). */
const ENGINE_OFFSET = new Vector3(0, -0.09, 0.75)
const MODEL_SCALE = 0.9
/** How strongly the hull reflects the environment map. */
const REFLECTION = 1

/**
 * The player's ship. Until the model kit arrives it's just the engine glow,
 * which looks like a comet: the voyage can start before the models load.
 */
export function createShip() {
  const root = new Group()
  const engine = createComet(0.45)
  const engineWorld = new Vector3()
  let model: Object3D | undefined
  // The engines light the warp ring and hull around them, and whatever the ship skims over.
  const engineLight = new PointLight('#ff2e87', 0, 2.5, 1.5)
  engineLight.position.copy(ENGINE_OFFSET).multiplyScalar(MODEL_SCALE)
  root.add(engineLight)

  return {
    object: root,
    /** The engine glow lives in world space so its trail stays behind as the ship moves. */
    glow: engine.object,
    materials: engine.materials,

    /** `environment` is a PMREM texture: it gives the hull something to reflect. */
    attachModel(object: Object3D, environment: Texture) {
      model = object
      model.scale.setScalar(MODEL_SCALE)
      model.traverse((node) => {
        if (!(node instanceof Mesh)) return
        const material = node.material as MeshStandardMaterial
        material.envMap = environment
        material.envMapIntensity = REFLECTION
      })
      engineLight.intensity = 1.5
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
      engineLight.intensity = 0
      if (model) model.visible = false
    },
    resetTrail: engine.reset,

    dispose() {
      engine.dispose()
    },
  }
}
