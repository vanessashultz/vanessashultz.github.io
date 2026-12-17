import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seededRandom } from '../engine/random'
import { angularDistance } from '../engine/sphere'
import type { PlanetSpec, SurfaceKind } from '../planets'
import { continent, LAND_MARGIN, SEA_LEVEL } from './terrain'

/** Which colour a part takes: one of the planet's, its glow, or a fixed one. */
type PlanetTint = 'low' | 'mid' | 'high' | 'glow'
type Tint = PlanetTint | `#${string}`

interface PropPart {
  geometry: () => BufferGeometry
  tint: Tint
  /** Brightness on top of the tint, to separate trunk from leaves and so on. */
  shade?: number
  /** Lit from within (windows, lamps). */
  glows?: boolean
}

interface PropStyle {
  /** Drawn with one shared transform per prop: one instanced mesh per part. */
  parts: readonly PropPart[]
  /** Random height range, as a multiple of the base geometry. */
  height: readonly [number, number]
  /** Most a prop leans away from upright, in radians. */
  lean: number
  /** Props per cluster. */
  cluster: readonly [number, number]
  /** Only on land (for worlds with seas). */
  landOnly: boolean
}

/** A two-tier pine: base at y = 0, about 1.3 tall. */
const pineTrunk = () => new CylinderGeometry(0.06, 0.09, 0.4, 5).translate(0, 0.2, 0)
const pineCrown = () =>
  merge(
    new ConeGeometry(0.42, 0.75, 6).translate(0, 0.65, 0),
    new ConeGeometry(0.3, 0.55, 6).translate(0, 1.0, 0),
  )

/**
 * Crisp low-poly scenery, flat-shaded like the ship and outposts, growing in
 * small clusters so the ground reads as places rather than a scatter.
 */
const STYLES: Record<SurfaceKind, PropStyle> = {
  // Pine groves on the islands.
  ocean: {
    parts: [
      { geometry: pineTrunk, tint: '#5a3d2e' },
      { geometry: pineCrown, tint: 'mid', shade: 0.72 },
    ],
    height: [0.8, 1.3],
    lean: 0.08,
    cluster: [3, 6],
    landOnly: true,
  },
  // Snowy pines: lilac boughs with white tips.
  ice: {
    parts: [
      { geometry: pineTrunk, tint: '#4a3a5e' },
      { geometry: pineCrown, tint: 'mid', shade: 0.85 },
      {
        geometry: () => new ConeGeometry(0.17, 0.32, 6).translate(0, 1.12, 0),
        tint: '#f4f2ff',
      },
    ],
    height: [0.8, 1.4],
    lean: 0.06,
    cluster: [3, 6],
    landOnly: false,
  },
  // Towers, each with a band of lit windows near the top.
  city: {
    parts: [
      {
        geometry: () => new BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0),
        tint: 'mid',
        shade: 0.8,
      },
      {
        geometry: () => new BoxGeometry(0.52, 0.12, 0.52).translate(0, 0.8, 0),
        tint: 'glow',
        glows: true,
      },
    ],
    height: [0.8, 2.6],
    lean: 0,
    cluster: [4, 8],
    landOnly: true,
  },
  // Standing stones, in rings and groups.
  aurora: {
    parts: [
      {
        geometry: () => new CylinderGeometry(0.16, 0.26, 1.3, 4).translate(0, 0.6, 0),
        tint: 'mid',
        shade: 0.9,
      },
    ],
    height: [0.7, 1.4],
    lean: 0.18,
    cluster: [3, 7],
    landOnly: false,
  },
  // Glowing shards (no planet uses this surface right now).
  crystal: {
    parts: [
      {
        geometry: () => new ConeGeometry(0.2, 1, 5).translate(0, 0.5, 0),
        tint: 'glow',
        glows: true,
      },
    ],
    height: [0.6, 1.2],
    lean: 0.25,
    cluster: [3, 5],
    landOnly: false,
  },
}

const Y_AXIS = new Vector3(0, 1, 0)
const X_AXIS = new Vector3(1, 0, 0)
/** Props stay small next to the ship and outposts, so the ground reads as scenery. */
const PROP_SCALE = 0.4
/** How far a cluster spreads around its centre, in radians. */
const CLUSTER_SPREAD = 0.07

/**
 * Scenery over a planet: one instanced draw call per part. It gives the
 * surface parallax, so skimming over it reads as speed. Keeps clear of
 * outposts and the landing point.
 */
export function createProps(spec: PlanetSpec, keepClear: readonly Vector3[], count: number) {
  const style = STYLES[spec.surface.kind]
  const [low, mid, high] = spec.surface.colors
  const tints: Record<PlanetTint, string> = { low, mid, high, glow: spec.surface.glow }

  const group = new Group()
  const meshes = style.parts.map((part) => {
    const color = new Color(part.tint.startsWith('#') ? part.tint : tints[part.tint as PlanetTint])
    const material = new MeshLambertMaterial({
      color: part.glows ? new Color('#1a1626') : color.clone().multiplyScalar(part.shade ?? 1),
      emissive: part.glows ? color : new Color(0x000000),
      emissiveIntensity: part.glows ? 1.4 : 0,
      flatShading: true,
    })
    const mesh = new InstancedMesh(part.geometry(), material, count)
    group.add(mesh)
    return mesh
  })

  const random = seededRandom(spec.radius * 97)
  const centre = new Vector3()
  const up = new Vector3()
  const tangent = new Vector3()
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  const spin = new Quaternion()
  const lean = new Quaternion()
  const scale = new Vector3()
  const position = new Vector3()
  const shade = new Color()
  let placed = 0

  const fits = (point: Vector3) =>
    !(style.landOnly && continent(point) < SEA_LEVEL + LAND_MARGIN) &&
    !keepClear.some((clear) => angularDistance(clear, point) < 0.13)

  for (let attempt = 0; attempt < count * 4 && placed < count; attempt++) {
    // A cluster centre, uniform on the sphere.
    const z = random() * 2 - 1
    const angle = random() * Math.PI * 2
    const ring = Math.sqrt(1 - z * z)
    centre.set(Math.cos(angle) * ring, Math.sin(angle) * ring, z)
    if (!fits(centre)) continue

    const [fewest, most] = style.cluster
    const members = fewest + Math.floor(random() * (most - fewest + 1))
    for (let m = 0; m < members && placed < count; m++) {
      // Each member sits a little way off the centre, in a random direction.
      tangent
        .set(random() - 0.5, random() - 0.5, random() - 0.5)
        .cross(centre)
        .normalize()
      up.copy(centre)
        .addScaledVector(tangent, m === 0 ? 0 : CLUSTER_SPREAD * Math.sqrt(random()))
        .normalize()
      if (!fits(up)) continue

      rotation
        .setFromUnitVectors(Y_AXIS, up)
        .multiply(spin.setFromAxisAngle(Y_AXIS, random() * 6))
        .multiply(lean.setFromAxisAngle(X_AXIS, (random() - 0.5) * 2 * style.lean))
      const height = style.height[0] + random() * (style.height[1] - style.height[0])
      const width = (0.8 + random() * 0.4) * PROP_SCALE
      scale.set(width, height * PROP_SCALE, width)
      position.copy(up).multiplyScalar(spec.radius - 0.05)
      matrix.compose(position, rotation, scale)
      shade.setScalar(0.85 + random() * 0.3)
      for (const mesh of meshes) {
        mesh.setMatrixAt(placed, matrix)
        mesh.setColorAt(placed, shade)
      }
      placed++
    }
  }

  for (const mesh of meshes) {
    mesh.count = placed
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  return {
    object: group,
    dispose() {
      for (const mesh of meshes) {
        mesh.geometry.dispose()
        ;(mesh.material as MeshLambertMaterial).dispose()
        mesh.dispose()
      }
    },
  }
}

function merge(...geometries: BufferGeometry[]) {
  const merged = mergeGeometries(geometries)
  for (const geometry of geometries) geometry.dispose()
  return merged
}
