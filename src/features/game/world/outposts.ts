import {
  AdditiveBlending,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Points,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Object3D,
  type Texture,
} from 'three'
import { SURFACE } from '../config'
import { seededRandom } from '../engine/random'
import type { Outpost, PlanetSpec } from '../planets'
import { glyphTexture } from './glyphs'
import type { ModelKit } from './models'

const OUTPOST_SCALE = 1
/** Height of the outpost's roof, where the projector cone starts. */
const ROOF_HEIGHT = 1.35
/** The floating glyph: its size, and its height above the ground. */
const GLYPH_SIZE = 1.25
const GLYPH_HEIGHT = 2.75
const BEAM_HEIGHT = 7
/** Local height (above the ground) of the name tag's anchor. */
const TAG_HEIGHT = 3.6
const Y_AXIS = new Vector3(0, 1, 0)
const WHITE = new Color('#ffffff')

/** Ignition timing, in seconds. */
const SHOCK_SECONDS = 1.3
const SPARK_SECONDS = 1.6
const SPARK_COUNT = 56
/** How far the shockwave rolls out, in planet radii. */
const SHOCK_REACH = 0.55
/** A surveyed planet re-flares its outposts one after another, this far apart. */
const CASCADE_STEP = 0.18

/** A dark, unvisited outpost: dim and colourless. */
const DORMANT_TINT = 0.32
const DORMANT_GLOW = 0.04
/**
 * A visited outpost glows all over: its own colour map doubles as its
 * emissive map, tinted by the planet, so it reads as lit even on the night side.
 */
const LIT_GLOW = 2.2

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

/** Flat glows on the ground: a soft disc (uRing 0) or a thin ring (uRing 1). */
const radialVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const radialFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uRing;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float halo = pow(max(1.0 - d, 0.0), 2.0);
  float ring = smoothstep(0.5, 0.92, d) * (1.0 - smoothstep(0.92, 1.0, d));
  float strength = mix(halo, ring, uRing) * uOpacity;
  gl_FragColor = vec4(uColor * strength, strength);
}
`

/** Sparks thrown up and out by an ignition, simulated entirely on the GPU. */
const sparkVertex = /* glsl */ `
attribute vec3 aVelocity;
uniform float uAge;
uniform float uSize;
varying float vLife;
void main() {
  vec3 p = aVelocity * uAge + vec3(0.0, -2.2 * uAge * uAge, 0.0);
  vLife = clamp(1.0 - uAge / ${SPARK_SECONDS.toFixed(2)}, 0.0, 1.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * vLife * (300.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`
const sparkFragment = /* glsl */ `
uniform vec3 uColor;
varying float vLife;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float strength = pow(max(1.0 - d, 0.0), 1.5) * vLife;
  vec3 hot = mix(uColor, vec3(1.0), 0.5 * vLife);
  gl_FragColor = vec4(hot * strength, strength);
}
`

function shaderMaterial(vertexShader: string, fragmentShader: string, uniforms: object) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
}

function sparkGeometry(seed: number) {
  const random = seededRandom(seed)
  const velocities = new Float32Array(SPARK_COUNT * 3)
  for (let i = 0; i < SPARK_COUNT; i++) {
    const angle = random() * Math.PI * 2
    const spread = 0.6 + random() * 1.8
    velocities[i * 3] = Math.cos(angle) * spread
    velocities[i * 3 + 1] = 1.6 + random() * 2.6
    velocities[i * 3 + 2] = Math.sin(angle) * spread
  }
  const geometry = new BufferGeometry()
  // Every spark starts at the origin; the shader moves it.
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(new Float32Array(SPARK_COUNT * 3), 3),
  )
  geometry.setAttribute('aVelocity', new Float32BufferAttribute(velocities, 3))
  return geometry
}

/** 0 before `t`, a sharp rise, then a long exponential tail. */
function flashAt(t: number) {
  if (t < 0) return 0
  if (t < 0.12) return t / 0.12
  return Math.exp(-(t - 0.12) * 2.4)
}

interface BaseMaterial {
  material: MeshStandardMaterial
  /** The model's own small lights (windows, lamps), shown while dormant. */
  lamps: Texture | null
}

/** Gives each outpost its own copy of the base's materials, so each can power on alone. */
function ownMaterials(base: Object3D) {
  const materials: BaseMaterial[] = []
  base.traverse((node) => {
    if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return
    const material = node.material.clone()
    node.material = material
    materials.push({ material, lamps: material.emissiveMap })
  })
  return materials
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
  /** Powers an outpost on for the first time. */
  ignite(index: number): void
  /** The planet is complete: every outpost re-flares in a cascade, starting from `index`. */
  celebrate(index: number): void
  update(time: number, dockedId: string | null, scanned: readonly string[]): void
  dispose(): void
}

/**
 * Places every outpost of a planet: the shared base, its glyph, a beacon you
 * can see over the horizon, a ring marking where to dock, the projector cone
 * that switches on while docked, and the effects of powering it on.
 */
export function createOutposts(
  spec: PlanetSpec,
  kit: ModelKit,
  positions: readonly Vector3[],
): Outposts {
  const group = new Group()
  const accent = new Color(spec.accent)
  const litGlow = new Color().copy(WHITE).lerp(accent, 0.55)
  const dockRadius = SURFACE.dockAngle * spec.radius
  const shockReach = SHOCK_REACH * spec.radius

  const beamGeometry = new CylinderGeometry(0.16, 0.5, BEAM_HEIGHT, 16, 1, true)
  beamGeometry.translate(0, BEAM_HEIGHT / 2, 0)
  const ringGeometry = new RingGeometry(dockRadius - 0.25, dockRadius, 64)
  ringGeometry.rotateX(-Math.PI / 2)
  // Narrow at the projector, widening as it rises; brightest at the base.
  const coneGeometry = new CylinderGeometry(1.5, 0.12, 2.6, 24, 1, true)
  coneGeometry.translate(0, ROOF_HEIGHT * OUTPOST_SCALE + 1.3, 0)
  const haloGeometry = new CircleGeometry(2.8, 48)
  haloGeometry.rotateX(-Math.PI / 2)
  const shockGeometry = new RingGeometry(0, 1, 96)
  shockGeometry.rotateX(-Math.PI / 2)
  const geometries: BufferGeometry[] = [
    beamGeometry,
    ringGeometry,
    coneGeometry,
    haloGeometry,
    shockGeometry,
  ]

  const glyphTextures = new Map(spec.outposts.map((o) => [o.landmark, glyphTexture(o.landmark)]))

  const sites = spec.outposts.map((outpost, i) => {
    const up = positions[i]!.clone().normalize()
    const root = new Group()
    root.position.copy(up).multiplyScalar(spec.radius)
    root.quaternion.setFromUnitVectors(Y_AXIS, up)
    // A different facing per outpost so the bases don't all look the same way.
    root.quaternion.multiply(new Quaternion().setFromAxisAngle(Y_AXIS, i * 2.4))

    const base = kit.outpost()
    base.scale.setScalar(OUTPOST_SCALE)
    const baseMaterials = ownMaterials(base)
    // What the outpost is about, drawn in the beacon's light.
    const glyphMaterial = new SpriteMaterial({
      map: glyphTextures.get(outpost.landmark),
      color: accent.clone(),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    const glyph = new Sprite(glyphMaterial)
    glyph.scale.setScalar(GLYPH_SIZE)
    glyph.position.y = GLYPH_HEIGHT

    const beamMaterial = shaderMaterial(beamVertex, beamFragment, {
      uColor: accent.clone(),
      uOpacity: 0.55,
      uTime: 0,
    })
    const ringMaterial = shaderMaterial(beamVertex, beamFragment, {
      uColor: accent.clone(),
      uOpacity: 0.5,
      uTime: 0,
    })
    const coneMaterial = shaderMaterial(beamVertex, beamFragment, {
      uColor: accent.clone(),
      uOpacity: 0,
      uTime: 0,
    })
    const haloMaterial = shaderMaterial(radialVertex, radialFragment, {
      uColor: accent.clone(),
      uOpacity: 0,
      uRing: 0,
    })
    const shockMaterial = shaderMaterial(radialVertex, radialFragment, {
      uColor: litGlow.clone(),
      uOpacity: 0,
      uRing: 1,
    })
    const sparkMaterial = shaderMaterial(sparkVertex, sparkFragment, {
      uColor: litGlow.clone(),
      uAge: 0,
      uSize: 0.22,
    })
    const sparkGeo = sparkGeometry(i * 31 + spec.outposts.length)
    geometries.push(sparkGeo)

    const beam = new Mesh(beamGeometry, beamMaterial)
    const ring = new Mesh(ringGeometry, ringMaterial)
    ring.position.y = 0.08
    const cone = new Mesh(coneGeometry, coneMaterial)
    const halo = new Mesh(haloGeometry, haloMaterial)
    halo.position.y = 0.05
    const shock = new Mesh(shockGeometry, shockMaterial)
    shock.position.y = 0.12
    shock.visible = false
    const sparks = new Points(sparkGeo, sparkMaterial)
    sparks.position.y = ROOF_HEIGHT * 0.6
    sparks.visible = false
    sparks.frustumCulled = false
    root.add(base, glyph, beam, ring, cone, halo, shock, sparks)
    group.add(root)

    return {
      outpost,
      up,
      root,
      baseMaterials,
      glyph,
      glyphMaterial,
      beam,
      beamMaterial,
      ringMaterial,
      coneMaterial,
      haloMaterial,
      shock,
      shockMaterial,
      sparks,
      sparkMaterial,
      projector: 0,
      /** Delay before the next flare, held until `update` knows the time. */
      pendingFlare: null as number | null,
      /** Whether that flare is the outpost's own power-on (shockwave and sparks). */
      pendingPowerOn: false,
      /** When it first powered on: it fades up from here and then stays lit. */
      poweredAt: null as number | null,
      /** The latest flare: its own power-on, or answering a surveyed planet. */
      flaredAt: null as number | null,
    }
  })
  type Site = (typeof sites)[number]

  const local = new Vector3()

  function setPower(site: Site, power: number, flash: number) {
    for (const { material, lamps } of site.baseMaterials) {
      const lit = power > 0
      // Swapping one map for another is free; only gaining or losing one recompiles.
      const emissiveMap = lit ? material.map : lamps
      if ((emissiveMap === null) !== (material.emissiveMap === null)) material.needsUpdate = true
      material.emissiveMap = emissiveMap
      material.color.setScalar(DORMANT_TINT + (1 - DORMANT_TINT) * power)
      material.emissive.copy(lit ? litGlow : WHITE)
      material.emissiveIntensity = lit ? power * LIT_GLOW + flash * 2.5 : DORMANT_GLOW
    }
    site.haloMaterial.uniforms.uOpacity!.value = power * 0.75 + flash * 0.9
  }

  for (const site of sites) setPower(site, 0, 0)

  return {
    object: group,
    sites: sites.map(({ outpost, up }) => ({ outpost, up })),
    tagPosition(index, target) {
      return sites[index]!.root.localToWorld(target.copy(local.set(0, TAG_HEIGHT, 0)))
    },
    ignite(index) {
      const site = sites[index]
      if (!site) return
      site.pendingFlare = 0
      site.pendingPowerOn = true
    },
    celebrate(index) {
      // Every outpost answers in turn, staying lit throughout.
      sites.forEach((site, i) => {
        const steps = (i - index + sites.length) % sites.length
        site.pendingFlare = 0.2 + steps * CASCADE_STEP
      })
    },
    update(time, dockedId, scanned) {
      for (const site of sites) {
        if (site.pendingFlare !== null) {
          site.flaredAt = time + site.pendingFlare
          if (site.pendingPowerOn) site.poweredAt = site.flaredAt
          site.pendingFlare = null
          site.pendingPowerOn = false
        }
        const docked = site.outpost.id === dockedId
        const lit = scanned.includes(site.outpost.id)

        // Power fades up over half a second from its power-on, then stays on for
        // good. (A scanned outpost that never powered on here is simply on.)
        const powered =
          site.poweredAt === null ? 1 : MathUtils.clamp((time - site.poweredAt) / 0.5, 0, 1)
        const power = lit ? powered : 0
        const flash = flashAt(site.flaredAt === null ? Infinity : time - site.flaredAt)
        setPower(site, power, flash)

        // The projector eases on and off rather than popping.
        site.projector += ((docked ? 1 : 0) - site.projector) * 0.08
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + site.up.x * 10)

        // Unvisited: a pulsing beacon that says "come here". Lit: a steady beam
        // that flares and widens on power-on and stays on.
        const beam = site.beamMaterial.uniforms
        beam.uTime!.value = time
        const resting = lit ? 0.25 + 0.2 * power : 0.5 + pulse * 0.25
        beam.uOpacity!.value = (docked ? 0.25 : resting) + flash * 1.6
        site.beam.scale.set(1 + flash * 1.4, 1 + flash * 0.5, 1 + flash * 1.4)

        // The glyph bobs in the beam: bright and calling while unvisited, a calm
        // planet-coloured glow once lit, and it bows out while you're docked.
        site.glyph.position.y = GLYPH_HEIGHT + Math.sin(time * 1.6 + site.up.y * 7) * 0.12
        const glyphTarget = docked ? 0 : lit ? 0.55 : 0.75 + pulse * 0.25
        site.glyphMaterial.opacity += (glyphTarget + flash - site.glyphMaterial.opacity) * 0.1
        site.glyphMaterial.color.copy(lit ? litGlow : accent)

        const ring = site.ringMaterial.uniforms
        ring.uOpacity!.value = lit && !docked ? 0.1 : 0.35 + pulse * 0.4

        const cone = site.coneMaterial.uniforms
        cone.uTime!.value = time
        cone.uOpacity!.value = site.projector * 0.45

        const burst = site.poweredAt === null ? Infinity : time - site.poweredAt
        const shockT = burst / SHOCK_SECONDS
        site.shock.visible = shockT >= 0 && shockT < 1
        if (site.shock.visible) {
          const eased = 1 - (1 - shockT) ** 3
          site.shock.scale.setScalar(0.5 + eased * shockReach)
          site.shockMaterial.uniforms.uOpacity!.value = (1 - shockT) ** 1.5 * 1.4
        }
        site.sparks.visible = burst >= 0 && burst < SPARK_SECONDS
        if (site.sparks.visible) site.sparkMaterial.uniforms.uAge!.value = burst
      }
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      for (const texture of glyphTextures.values()) texture.dispose()
      for (const site of sites) {
        for (const { material } of site.baseMaterials) material.dispose()
        site.glyphMaterial.dispose()
        site.beamMaterial.dispose()
        site.ringMaterial.dispose()
        site.coneMaterial.dispose()
        site.haloMaterial.dispose()
        site.shockMaterial.dispose()
        site.sparkMaterial.dispose()
      }
    },
  }
}
