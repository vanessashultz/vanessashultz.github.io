import { gsap } from 'gsap'
import {
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  OctahedronGeometry,
  Points,
  Quaternion,
  Vector3,
  type Object3D,
  type Texture,
} from 'three'
import type { MotePosition } from './layout'
import {
  allocatePoints,
  createPointGeometry,
  createPointMaterial,
  writeColor,
} from './pointMaterial'

export const MOTE_COLORS = ['#ff4fa3', '#2ff0e3', '#b77bff'] as const
/** The soft glow behind each crystal, so it still reads against dark space. */
const GLOW_SIZE = 22
/** Crystal height, in world units. */
const CRYSTAL_SIZE = 0.8
/** Radians per second each crystal turns. */
const SPIN = 1.1

interface StardustOptions {
  /** Crystal size, in world units. */
  crystal?: number
  /** Glow size, in points. */
  glow?: number
  /**
   * The object the motes live in, when that isn't the scene (a planet's
   * surface), so the whoosh can find the ship.
   */
  space?: Object3D
  /** Reflections for the facets' glints. */
  environment?: Texture
}

/**
 * Stardust: small faceted crystals, slowly spinning, each with a soft glow
 * behind it. One instanced mesh per colour plus one point cloud for the glows.
 * A caught crystal whooshes into the ship, flaring as it goes.
 */
export function createStardust(
  motes: readonly MotePosition[],
  { crystal = CRYSTAL_SIZE, glow = GLOW_SIZE, space, environment }: StardustOptions = {},
) {
  const group = new Group()

  // The glows.
  const data = allocatePoints(motes.length)
  motes.forEach(({ x, y, z }, i) => {
    data.positions.set([x, y, z], i * 3)
    writeColor(data.colors, i, MOTE_COLORS[i % MOTE_COLORS.length]!)
    data.sizes[i] = glow
    data.phases[i] = i * 0.7
  })
  const glowGeometry = createPointGeometry(data)
  const material = createPointMaterial({ twinkle: 0.2, opacity: 0.7 })
  const glows = new Points(glowGeometry, material)
  glows.frustumCulled = false
  group.add(glows)
  const sizeAttribute = glowGeometry.getAttribute('aSize')
  const positionAttribute = glowGeometry.getAttribute('position')

  // The crystals: a stretched octahedron, flat-shaded so every facet catches light.
  const crystalGeometry = new OctahedronGeometry(0.5, 0).scale(0.8, 1.4, 0.8)
  const meshes = MOTE_COLORS.map((color, c) => {
    const mesh = new InstancedMesh(
      crystalGeometry,
      new MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.55,
        metalness: 0.35,
        roughness: 0.12,
        flatShading: true,
        envMap: environment ?? null,
        envMapIntensity: 1.6,
      }),
      motes.filter((_, i) => i % MOTE_COLORS.length === c).length,
    )
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  })

  /** Per mote: how big its crystal is (1 at rest, 0 once caught) and its extra spin. */
  const scales = new Float32Array(motes.length).fill(1)
  const spins = new Float32Array(motes.length)
  const matrix = new Matrix4()
  const position = new Vector3()
  const rotation = new Euler()
  const quaternion = new Quaternion()
  const scale = new Vector3()
  const local = new Vector3()

  function placeCrystals(time: number) {
    for (let i = 0; i < motes.length; i++) {
      position.fromArray(data.positions, i * 3)
      // Each turns on its own tilted axis, so they never spin in lockstep.
      rotation.set(0.35 + Math.sin(i) * 0.2, time * SPIN + i * 1.3 + spins[i]!, Math.cos(i) * 0.25)
      quaternion.setFromEuler(rotation)
      scale.setScalar(crystal * scales[i]!)
      matrix.compose(position, quaternion, scale)
      meshes[i % MOTE_COLORS.length]!.setMatrixAt(Math.floor(i / MOTE_COLORS.length), matrix)
    }
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
  }
  placeCrystals(0)

  return {
    object: group,
    material,

    /** Pulls mote `index` into `target` (the ship, followed live) and puts it out. */
    collect(index: number, target: Vector3) {
      const from = data.positions.slice(index * 3, index * 3 + 3)
      const pull = { t: 0 }
      gsap.to(pull, {
        t: 1,
        duration: 0.3,
        ease: 'power2.in',
        onUpdate: () => {
          const { t } = pull
          local.copy(target)
          space?.worldToLocal(local)
          data.positions[index * 3] = from[0]! + (local.x - from[0]!) * t
          data.positions[index * 3 + 1] = from[1]! + (local.y - from[1]!) * t
          data.positions[index * 3 + 2] = from[2]! + (local.z - from[2]!) * t
          // Flares and whirls as it's caught, then vanishes into the hull.
          const flare = (1 + 0.9 * Math.sin(t * Math.PI)) * (1 - t * t)
          scales[index] = flare
          spins[index] = t * 9
          data.sizes[index] = glow * 1.6 * flare
          positionAttribute.needsUpdate = true
          sizeAttribute.needsUpdate = true
        },
      })
    },

    update(time: number) {
      material.uniforms.uTime!.value = time
      placeCrystals(time)
    },

    dispose() {
      glowGeometry.dispose()
      material.dispose()
      crystalGeometry.dispose()
      for (const mesh of meshes) {
        ;(mesh.material as MeshStandardMaterial).dispose()
        mesh.dispose()
      }
    },
  }
}
