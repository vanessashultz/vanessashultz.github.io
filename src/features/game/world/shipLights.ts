import {
  AdditiveBlending,
  Color,
  MathUtils,
  Mesh,
  ShaderMaterial,
  Vector3,
  type Object3D,
} from 'three'

/** How many nearby crystals light the hull at once. */
const GLINTS = 3
/** Crystals further than this from the ship don't reach it. */
const GLINT_RANGE = 10
const GLINT_STRENGTH = 1.2
/** Closer than this, a crystal counts as touching: its glint holds steady instead of blowing out. */
const NEAREST = 2.5
/** A caught crystal's glow around the hull's outline. */
const FLASH_STRENGTH = 2.2
const FLASH_DECAY = 7
/** How quickly the planet's glow follows changes, per second. */
const BOUNCE_RESPONSE = 3
const BOUNCE_STRENGTH = 0.45

const vertexShader = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const fragmentShader = /* glsl */ `
uniform vec3 uSourcePosition[${GLINTS}];
uniform vec3 uSourceColor[${GLINTS}];
uniform vec3 uFlashColor;
uniform vec3 uBounceDirection;
uniform vec3 uBounceColor;
varying vec3 vNormal;
varying vec3 vWorld;

void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 view = normalize(cameraPosition - vWorld);
  float rim = pow(1.0 - max(dot(n, view), 0.0), 2.5);

  vec3 light = vec3(0.0);
  for (int i = 0; i < ${GLINTS}; i++) {
    vec3 toSource = uSourcePosition[i] - vWorld;
    // Never closer than NEAREST, so a crystal brushing the hull doesn't flood it.
    float distance = max(length(toSource), ${NEAREST.toFixed(1)});
    vec3 l = normalize(toSource);
    float facing = max(dot(n, l), 0.0);
    // Reflections only: a sharp highlight where a panel mirrors the crystal
    // toward you, and a tint along the edges facing it. No flat fill.
    float highlight = pow(max(dot(n, normalize(l + view)), 0.0), 40.0);
    float falloff = 1.0 / (1.0 + distance * distance * 0.1);
    light += uSourceColor[i] * (highlight * 2.0 + facing * rim * 0.8) * falloff;
  }

  // A caught crystal: its colour glows around the hull's outline, then fades.
  light += uFlashColor * rim;

  // The planet's glow: the side facing it, strongest at the grazing edges.
  float towardPlanet = max(dot(n, uBounceDirection), 0.0);
  light += uBounceColor * towardPlanet * (0.25 + rim * 1.6);

  gl_FragColor = vec4(light, 1.0);
}
`

export interface GlintSource {
  x: number
  y: number
  z: number
  color: string
}

export interface Bounce {
  /** Unit vector from the ship toward the planet. */
  toward: Vector3
  color: string
  /** 0 to 1. */
  strength: number
}

/**
 * What the ship's glossy hull picks up from its surroundings: the nearest
 * crystals glint off it in their colours, a caught one flashes across it, and
 * a nearby planet washes its facing side in its glow. Drawn as a thin additive
 * sheen over the hull rather than with scene lights, which barely register on
 * this model (its look is mostly its own glow texture and reflections) and
 * would light everything else too.
 */
export function createShipLights(ship: Object3D) {
  const sourcePositions = Array.from({ length: GLINTS }, () => new Vector3(0, -1e4, 0))
  const sourceColors = Array.from({ length: GLINTS }, () => new Color(0, 0, 0))
  const flashGlow = new Color(0, 0, 0)
  const bounceDirection = new Vector3(0, -1, 0)
  const bounceColor = new Color(0, 0, 0)
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uSourcePosition: { value: sourcePositions },
      uSourceColor: { value: sourceColors },
      uFlashColor: { value: flashGlow },
      uBounceDirection: { value: bounceDirection },
      uBounceColor: { value: bounceColor },
    },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })

  const flashColor = new Color()
  let flash = 0
  let bounceStrength = 0
  const planetColor = new Color()
  const shipPosition = new Vector3()
  const nearest: { source: GlintSource; distance: number }[] = []
  const overlays: Mesh[] = []

  return {
    /** Lays the sheen over every mesh of the ship's model. */
    attach(model: Object3D) {
      const meshes: Mesh[] = []
      model.traverse((node) => {
        if (node instanceof Mesh) meshes.push(node)
      })
      for (const mesh of meshes) {
        const overlay = new Mesh(mesh.geometry, material)
        overlay.renderOrder = 1
        overlays.push(overlay)
        mesh.add(overlay)
      }
    },

    /** A caught crystal's colour sweeps over the hull. */
    flash(color: string) {
      flashColor.set(color)
      flash = 1
    },

    /**
     * Call each frame, after the ship has moved. `sources[0..count)` are the
     * crystals that could light the hull.
     */
    update(dt: number, sources: readonly GlintSource[], count: number, planet: Bounce | null) {
      ship.getWorldPosition(shipPosition)

      // The closest few crystals in range.
      nearest.length = 0
      for (let i = 0; i < count; i++) {
        const source = sources[i]!
        const distance = Math.hypot(
          source.x - shipPosition.x,
          source.y - shipPosition.y,
          source.z - shipPosition.z,
        )
        if (distance <= GLINT_RANGE) nearest.push({ source, distance })
      }
      nearest.sort((a, b) => a.distance - b.distance)
      for (let i = 0; i < GLINTS; i++) {
        const near = nearest[i]
        if (!near) {
          sourceColors[i]!.setRGB(0, 0, 0)
          continue
        }
        sourcePositions[i]!.set(near.source.x, near.source.y, near.source.z)
        const closeness = 1 - near.distance / GLINT_RANGE
        sourceColors[i]!.set(near.source.color).multiplyScalar(GLINT_STRENGTH * closeness)
      }

      flash *= Math.exp(-FLASH_DECAY * dt)
      flashGlow.copy(flashColor).multiplyScalar(flash * FLASH_STRENGTH)

      bounceStrength = MathUtils.damp(bounceStrength, planet?.strength ?? 0, BOUNCE_RESPONSE, dt)
      if (planet) {
        bounceDirection.copy(planet.toward)
        planetColor.set(planet.color)
      }
      bounceColor.copy(planetColor).multiplyScalar(bounceStrength * BOUNCE_STRENGTH)
    },

    dispose() {
      for (const overlay of overlays) overlay.removeFromParent()
      material.dispose()
    },
  }
}
