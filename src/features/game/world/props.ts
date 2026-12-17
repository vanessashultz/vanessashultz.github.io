import {
  BoxGeometry,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import { seededRandom } from '../engine/random'
import { angularDistance } from '../engine/sphere'
import type { PlanetSpec, SurfaceKind } from '../planets'
import { continent, LAND_MARGIN, SEA_LEVEL } from './terrain'

interface PropStyle {
  geometry: () => BufferGeometry
  /** Which of the planet's colours to use, and whether it glows. */
  tint: 'mid' | 'high' | 'glow'
  /** Random height range, as a multiple of the base geometry. */
  height: readonly [number, number]
  /** Only on land (for worlds with seas). */
  landOnly: boolean
}

/** Soft, rounded scenery: a few calm accents, never a field of spikes. */
const STYLES: Record<SurfaceKind, PropStyle> = {
  // Round shrubs on the islands.
  ocean: {
    geometry: () => new IcosahedronGeometry(0.6, 1).translate(0, 0.3, 0),
    tint: 'mid',
    height: [0.8, 1.2],
    landOnly: true,
  },
  // Smooth snow mounds.
  ice: {
    geometry: () => new SphereGeometry(0.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    tint: 'high',
    height: [0.5, 0.9],
    landOnly: false,
  },
  // Low, tidy buildings.
  city: {
    geometry: () => new BoxGeometry(0.8, 1, 0.8).translate(0, 0.5, 0),
    tint: 'mid',
    height: [0.6, 1.6],
    landOnly: true,
  },
  // Rounded stones.
  aurora: {
    geometry: () => new IcosahedronGeometry(0.55, 1).translate(0, 0.15, 0),
    tint: 'mid',
    height: [0.6, 1],
    landOnly: false,
  },
  // Glowing domes.
  crystal: {
    geometry: () => new SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    tint: 'glow',
    height: [0.7, 1.1],
    landOnly: false,
  },
}

const Y_AXIS = new Vector3(0, 1, 0)
/** Props stay small next to the ship and outposts, so the ground reads as scenery. */
const PROP_SCALE = 0.3

/**
 * Scenery scattered over a planet in one instanced draw call. It gives the
 * surface parallax, so skimming over it reads as speed. Keeps clear of
 * outposts and the landing point.
 */
export function createProps(spec: PlanetSpec, keepClear: readonly Vector3[], count: number) {
  const style = STYLES[spec.surface.kind]
  const geometry = style.geometry()
  const [, mid, high] = spec.surface.colors
  const base = new Color(
    style.tint === 'high' ? high : style.tint === 'glow' ? spec.surface.glow : mid,
  )
  const material = new MeshLambertMaterial({
    color: style.tint === 'glow' ? new Color('#1c1840') : base.clone().multiplyScalar(0.8),
    emissive: style.tint === 'glow' ? base : new Color(0x000000),
    emissiveIntensity: style.tint === 'glow' ? 0.9 : 0,
  })
  const mesh = new InstancedMesh(geometry, material, count)

  const random = seededRandom(spec.radius * 97)
  const up = new Vector3()
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  const spin = new Quaternion()
  const scale = new Vector3()
  const position = new Vector3()
  const shade = new Color()
  let placed = 0

  for (let attempt = 0; attempt < count * 6 && placed < count; attempt++) {
    // Uniform on the sphere.
    const z = random() * 2 - 1
    const angle = random() * Math.PI * 2
    const ring = Math.sqrt(1 - z * z)
    up.set(Math.cos(angle) * ring, Math.sin(angle) * ring, z)
    if (style.landOnly && continent(up) < SEA_LEVEL + LAND_MARGIN) continue
    if (keepClear.some((point) => angularDistance(point, up) < 0.13)) continue

    rotation.setFromUnitVectors(Y_AXIS, up).multiply(spin.setFromAxisAngle(Y_AXIS, random() * 6))
    const height = style.height[0] + random() * (style.height[1] - style.height[0])
    const width = (0.7 + random() * 0.6) * PROP_SCALE
    scale.set(width, height * PROP_SCALE, width)
    position.copy(up).multiplyScalar(spec.radius - 0.05)
    mesh.setMatrixAt(placed, matrix.compose(position, rotation, scale))
    mesh.setColorAt(placed, shade.setScalar(0.75 + random() * 0.5))
    placed++
  }
  mesh.count = placed
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

  return {
    object: mesh,
    dispose() {
      geometry.dispose()
      material.dispose()
      mesh.dispose()
    },
  }
}
