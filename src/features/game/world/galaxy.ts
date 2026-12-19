import { gsap } from 'gsap'
import { BufferAttribute, Group, Points } from 'three'
import { createPointMaterial } from './pointMaterial'
import { seededRandom } from '../engine/random'

/**
 * "Galaxy Collision 1 - Milky Way x Andromeda" by ADITYA 3D (CC BY 4.0): a baked
 * n-body merger, prepared by `scripts/galaxy/build_galaxy.py`.
 */
const GALAXY_URL = '/models/galaxy.bin.gz'
const HEADER_BYTES = 4 + 4 + 4 + 4 + 12 + 12
const OPACITY = 1
const FADE_SECONDS = 2.5

export interface GalaxyData {
  stars: number
  frames: Uint8Array[]
  colors: Uint8Array
  boxMin: [number, number, number]
  boxSize: [number, number, number]
}

/** Reads the baked file's layout (documented in the build script). */
export function parseGalaxy(buffer: ArrayBuffer): GalaxyData {
  const view = new DataView(buffer)
  const magic = String.fromCharCode(...new Uint8Array(buffer, 0, 4))
  if (magic !== 'GLXY') throw new Error('Not a galaxy file')
  const stars = view.getUint32(4, true)
  const frameCount = view.getUint32(8, true)
  const float = (offset: number) => view.getFloat32(offset, true)
  const boxMin: GalaxyData['boxMin'] = [float(16), float(20), float(24)]
  const boxSize: GalaxyData['boxSize'] = [float(28), float(32), float(36)]
  const stride = stars * 3
  if (buffer.byteLength !== HEADER_BYTES + stride * (frameCount + 1)) {
    throw new Error('Galaxy file is truncated')
  }
  const colors = new Uint8Array(buffer, HEADER_BYTES, stride)
  const frames = Array.from(
    { length: frameCount },
    (_, i) => new Uint8Array(buffer, HEADER_BYTES + stride * (i + 1), stride),
  )
  return { stars, frames, colors, boxMin, boxSize }
}

async function fetchGalaxy(): Promise<GalaxyData> {
  const response = await fetch(GALAXY_URL)
  if (!response.ok) throw new Error(`Galaxy failed to load: ${response.status}`)
  let bytes = await response.arrayBuffer()
  // Unzip it ourselves, unless the server already did.
  const head = new Uint8Array(bytes, 0, 2)
  if (head[0] === 0x1f && head[1] === 0x8b) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    bytes = await new Response(stream).arrayBuffer()
  }
  return parseGalaxy(bytes)
}

let pending: Promise<GalaxyData> | undefined

/** Starts the download early; safe to call repeatedly. */
export function loadGalaxy(): Promise<GalaxyData> {
  pending ??= fetchGalaxy().catch((error: unknown) => {
    pending = undefined
    throw error
  })
  return pending
}

/** The galaxy collision as one point cloud that plays through its keyframes. */
export function createGalaxy({ stars, frames, colors, boxMin, boxSize }: GalaxyData) {
  const random = seededRandom(2026)
  const sizes = new Float32Array(stars)
  const phases = new Float32Array(stars)
  const jitter = new Float32Array(stars * 3)
  jitter.forEach((_, i) => (jitter[i] = random() - 0.5))
  for (let i = 0; i < stars; i++) {
    sizes[i] = 6 + random() * random() * 10
    phases[i] = random() * Math.PI * 2
  }

  const keyframes = frames.map((frame) => new BufferAttribute(frame, 3, true))
  const first = keyframes[0]!
  const material = createPointMaterial({ morph: true, twinkle: 0.3, opacity: 0 })
  material.uniforms.uBoxMin!.value.set(...boxMin)
  material.uniforms.uBoxSize!.value.set(...boxSize)

  const points = new Points(undefined, material)
  const { geometry } = points
  geometry.setAttribute('position', first)
  geometry.setAttribute('aFrom', first)
  geometry.setAttribute('aTo', keyframes[1] ?? first)
  geometry.setAttribute('aColor', new BufferAttribute(colors, 3, true))
  geometry.setAttribute('aSize', new BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new BufferAttribute(phases, 1))
  geometry.setAttribute('aJitter', new BufferAttribute(jitter, 3))
  points.frustumCulled = false // positions come from the shader
  // Centre the cloud in its group, so moving and turning the group works about its middle.
  points.position.set(
    ...(boxMin.map((low, axis) => -(low + boxSize[axis]! / 2)) as GalaxyData['boxMin']),
  )
  const group = new Group()
  group.add(points)

  let shown = -1
  const fade = { opacity: 0 }
  gsap.to(fade, { opacity: OPACITY, duration: FADE_SECONDS, ease: 'power1.inOut' })

  return {
    object: group,
    material,
    /** `progress` runs the collision from 0 (two galaxies) to 1 (merged). */
    update(progress: number, time: number) {
      const at = Math.min(Math.max(progress, 0), 1) * (keyframes.length - 1)
      const index = Math.min(Math.floor(at), keyframes.length - 2)
      if (index !== shown) {
        geometry.setAttribute('aFrom', keyframes[index]!)
        geometry.setAttribute('aTo', keyframes[index + 1]!)
        shown = index
      }
      material.uniforms.uMorph!.value = at - index
      material.uniforms.uTime!.value = time
      material.uniforms.uOpacity!.value = fade.opacity
    },
    dispose() {
      gsap.killTweensOf(fade)
      geometry.dispose()
      material.dispose()
    },
  }
}

export type Galaxy = ReturnType<typeof createGalaxy>
