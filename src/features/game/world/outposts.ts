import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { SURFACE } from '../config'
import type { Outpost, PlanetSpec } from '../planets'
import type { ModelKit } from './models'

const OUTPOST_SCALE = 0.9
const LANDMARK_SCALE = 1.05
const BEAM_HEIGHT = 7
/** Local heights (above the ground) for the UI's anchors. */
const TAG_HEIGHT = 3.6
const HOLOGRAM_HEIGHT = 2.2
const Y_AXIS = new Vector3(0, 1, 0)
const SCANNED = new Color('#f4f2fa')

/** A vertical gradient: bright at the base, fading to nothing at the top. */
const beamVertex = /* glsl */ `
varying float vHeight;
void main() {
  vHeight = uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const beamFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying float vHeight;
void main() {
  float fade = pow(1.0 - vHeight, 1.6);
  float shimmer = 0.85 + 0.15 * sin(vHeight * 30.0 - uTime * 6.0);
  float strength = fade * shimmer * uOpacity;
  gl_FragColor = vec4(uColor * strength, strength);
}
`

function glowMaterial(color: string, opacity: number) {
  return new ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    uniforms: {
      uColor: { value: new Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
}

export interface OutpostSite {
  outpost: Outpost
  /** Unit vector from the planet's centre. */
  up: Vector3
}

export interface Outposts {
  object: Group
  sites: readonly OutpostSite[]
  /** World position of an outpost's floating name tag. */
  tagPosition(index: number, target: Vector3): Vector3
  /** World position the hologram projects from. */
  hologramPosition(index: number, target: Vector3): Vector3
  update(time: number, dockedId: string | null, scanned: readonly string[]): void
  dispose(): void
}

/**
 * Places every outpost of a planet: the shared pad, its landmark, a beacon you
 * can see over the horizon, a ring marking where to dock, and the projector
 * cone that switches on while docked.
 */
export function createOutposts(
  spec: PlanetSpec,
  kit: ModelKit,
  positions: readonly Vector3[],
): Outposts {
  const group = new Group()
  const dockRadius = SURFACE.dockAngle * spec.radius
  const beamGeometry = new CylinderGeometry(0.16, 0.5, BEAM_HEIGHT, 16, 1, true)
  beamGeometry.translate(0, BEAM_HEIGHT / 2, 0)
  const ringGeometry = new RingGeometry(dockRadius - 0.25, dockRadius, 64)
  ringGeometry.rotateX(-Math.PI / 2)
  // Narrow at the projector, widening as it rises; brightest at the base.
  const coneGeometry = new CylinderGeometry(1.5, 0.12, 2.6, 24, 1, true)
  coneGeometry.translate(0, 0.8 * OUTPOST_SCALE + 1.3, 0)

  const sites = spec.outposts.map((outpost, i) => {
    const up = positions[i]!.clone().normalize()
    const root = new Group()
    root.position.copy(up).multiplyScalar(spec.radius)
    root.quaternion.setFromUnitVectors(Y_AXIS, up)
    // A different facing per outpost so the landmarks don't all look the same way.
    root.quaternion.multiply(new Quaternion().setFromAxisAngle(Y_AXIS, i * 2.4))

    const pad = kit.outpost()
    pad.scale.setScalar(OUTPOST_SCALE)
    const landmark = kit.landmark(outpost.landmark)
    landmark.scale.setScalar(LANDMARK_SCALE)
    landmark.position.set(1.6, 0, 0.25)
    landmark.rotation.y = -0.6

    const beamMaterial = glowMaterial(spec.accent, 0.55)
    const ringMaterial = glowMaterial(spec.accent, 0.5)
    const coneMaterial = glowMaterial(spec.accent, 0)
    const beam = new Mesh(beamGeometry, beamMaterial)
    const ring = new Mesh(ringGeometry, ringMaterial)
    ring.position.y = 0.08
    const cone = new Mesh(coneGeometry, coneMaterial)
    root.add(pad, landmark, beam, ring, cone)
    group.add(root)

    return { outpost, up, root, beamMaterial, ringMaterial, coneMaterial, projector: 0 }
  })

  const accent = new Color(spec.accent)
  const local = new Vector3()

  return {
    object: group,
    sites: sites.map(({ outpost, up }) => ({ outpost, up })),
    tagPosition(index, target) {
      return sites[index]!.root.localToWorld(target.copy(local.set(0, TAG_HEIGHT, 0)))
    },
    hologramPosition(index, target) {
      return sites[index]!.root.localToWorld(target.copy(local.set(0, HOLOGRAM_HEIGHT, 0)))
    },
    update(time, dockedId, scanned) {
      for (const site of sites) {
        const docked = site.outpost.id === dockedId
        const done = scanned.includes(site.outpost.id)
        // The projector eases on and off rather than popping.
        site.projector += ((docked ? 1 : 0) - site.projector) * 0.08
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + site.up.x * 10)

        const beam = site.beamMaterial.uniforms
        beam.uTime!.value = time
        beam.uOpacity!.value = docked ? 0.25 : done ? 0.18 : 0.5 + pulse * 0.25
        ;(beam.uColor!.value as Color).copy(done ? SCANNED : accent)

        const ring = site.ringMaterial.uniforms
        ring.uOpacity!.value = done && !docked ? 0.12 : 0.35 + pulse * 0.4
        ;(ring.uColor!.value as Color).copy(done ? SCANNED : accent)

        const cone = site.coneMaterial.uniforms
        cone.uTime!.value = time
        cone.uOpacity!.value = site.projector * 0.45
      }
    },
    dispose() {
      beamGeometry.dispose()
      ringGeometry.dispose()
      coneGeometry.dispose()
      for (const site of sites) {
        site.beamMaterial.dispose()
        site.ringMaterial.dispose()
        site.coneMaterial.dispose()
      }
    },
  }
}
