import { Mesh, MeshStandardMaterial, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

/** "Spaceship" by Darren McNerney 3D (CC BY 4.0); prepared by `scripts/blender/ship/build_spaceship.py`. */
const SHIP_URL = '/models/ship.glb'
/** Textured, smooth-shaded; built by `scripts/blender/outpost/`. */
const OUTPOST_URL = '/models/outpost.glb'

export interface ModelKit {
  ship(): Object3D
  outpost(): Object3D
  dispose(): void
}

let pending: Promise<ModelKit> | undefined

function disposeMesh(node: Object3D) {
  if (!(node instanceof Mesh)) return
  node.geometry.dispose()
  const materials = Array.isArray(node.material) ? node.material : [node.material]
  for (const material of materials) {
    if (material instanceof MeshStandardMaterial) {
      material.map?.dispose()
      material.emissiveMap?.dispose()
    }
    material.dispose()
  }
}

/**
 * Loads the model kit once per page; later calls share it. Clones share
 * geometry and materials, so a planet full of outposts costs a handful of
 * GPU buffers.
 */
export function loadModels(): Promise<ModelKit> {
  const loader = new GLTFLoader()
  pending ??= Promise.all([loader.loadAsync(SHIP_URL), loader.loadAsync(OUTPOST_URL)]).then(
    ([{ scene: shipScene }, { scene: outpostScene }]) => {
      // A group of sub-meshes, one per material.
      const ship = shipScene.getObjectByName('Ship')
      if (!ship) throw new Error(`Model "Ship" is missing from ${SHIP_URL}`)

      const outpost = outpostScene.getObjectByName('Outpost')
      if (!outpost) throw new Error(`Model "Outpost" is missing from ${OUTPOST_URL}`)

      return {
        ship: () => ship.clone(),
        outpost: () => outpost.clone(),
        dispose() {
          for (const root of [shipScene, outpostScene]) root.traverse(disposeMesh)
          pending = undefined
        },
      }
    },
  )
  return pending
}
