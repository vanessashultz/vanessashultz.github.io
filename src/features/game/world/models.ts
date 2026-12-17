import { Mesh, MeshStandardMaterial, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { Landmark } from '../planets'

/** Built by `scripts/blender/build_models.py`. */
const MODELS_URL = '/models/voyage.glb'

export interface ModelKit {
  ship(): Object3D
  outpost(): Object3D
  landmark(kind: Landmark): Object3D
  dispose(): void
}

let pending: Promise<ModelKit> | undefined

/**
 * Loads the model kit once per page; later calls share it. Clones share
 * geometry and materials, so a planet full of outposts costs a handful of
 * GPU buffers.
 */
export function loadModels(): Promise<ModelKit> {
  pending ??= new GLTFLoader().loadAsync(MODELS_URL).then(({ scene }) => {
    // No normals ship in the file: shade flat from screen-space derivatives.
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      for (const material of materials) {
        if (material instanceof MeshStandardMaterial) {
          material.flatShading = true
          material.needsUpdate = true
        }
      }
    })
    // Each model is a top-level node (a group of sub-meshes when it has several materials).
    const byName = new Map(scene.children.map((node) => [node.name, node]))

    const clone = (name: string) => {
      const source = byName.get(name)
      if (!source) throw new Error(`Model "${name}" is missing from ${MODELS_URL}`)
      const copy = source.clone()
      copy.position.set(0, 0, 0)
      copy.rotation.set(0, 0, 0)
      copy.scale.set(1, 1, 1)
      return copy
    }

    return {
      ship: () => clone('Ship'),
      outpost: () => clone('Outpost'),
      landmark: (kind) => clone(`Landmark_${kind}`),
      dispose() {
        scene.traverse((node) => {
          if (!(node instanceof Mesh)) return
          node.geometry.dispose()
          const materials = Array.isArray(node.material) ? node.material : [node.material]
          for (const material of materials) material.dispose()
        })
        pending = undefined
      },
    }
  })
  return pending
}
