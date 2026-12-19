import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  Group,
  Mesh,
  RingGeometry,
  ShaderMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Material,
  type BufferGeometry,
  type Texture,
} from 'three'
import type { PlanetSpec, SurfaceKind } from '../planets'
import { NOISE_GLSL } from './noise.glsl'
import { CONTINENT_GLSL } from './terrain'

/** Where the light comes from, in world space; shared with the scene's lights. */
export const SUN_DIRECTION = new Vector3(0.55, 0.45, 0.7).normalize()

/** The atmosphere shell's radius as a multiple of the planet's. */
const ATMOSPHERE_SCALE = 1.28

const color = (value: string) => new Color(value)

const TEXTURE_DIR = '/textures/planets/'
/** Every moon wears the same map, tinted by its colour. */
const MOON_MAP = `${TEXTURE_DIR}moon-surface.webp`

const KIND_DEFINES: Record<SurfaceKind, string> = {
  ocean: 'KIND_OCEAN',
  ice: 'KIND_ICE',
  city: 'KIND_CITY',
  aurora: 'KIND_AURORA',
  crystal: 'KIND_CRYSTAL',
}

const surfaceVertex = /* glsl */ `
varying vec3 vDirection;
varying vec3 vNormalWorld;
varying vec3 vWorld;
varying vec2 vUv;

void main() {
  vUv = uv;
  vDirection = normalize(position);
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

/** One shader, five worlds: each kind compiles only its own branch. */
const surfaceFragment = /* glsl */ `
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec3 uAtmosphere;
uniform vec3 uGlow;
uniform vec3 uSun;
uniform float uTime;

varying vec3 vDirection;
varying vec3 vNormalWorld;
varying vec3 vWorld;
varying vec2 vUv;

${NOISE_GLSL}
${CONTINENT_GLSL}

#ifdef TEXTURED
uniform sampler2D uMap;
uniform sampler2D uClouds;
uniform sampler2D uLights;
uniform vec3 uTint;
uniform vec3 uCloudTint;
uniform float uCloudOpacity;
uniform float uGas;
uniform float uWind;
/** 0 until the maps arrive: the planet shows a flat colour meanwhile. */
uniform float uReady;

/** Seconds each flow phase lasts before it cross-fades into the other. */
const float FLOW_CYCLE = 6.0;

/**
 * Gas in motion: the layer spins slowly, its bands run at different speeds by
 * latitude, and it eddies around a fixed swirl field. The banding and eddies
 * come from two phases that cross-fade, so the shear never smears the map.
 */
vec4 flowing(sampler2D map, vec2 uv, vec3 n, float speed) {
  float latitude = uv.y * 2.0 - 1.0;
  vec2 swirl = vec2(snoise(n * 1.6), snoise(n * 1.6 + 17.0));
  // u spans twice the angle v does, so halve sideways motion to keep eddies round.
  vec2 flow = vec2((1.0 - latitude * latitude) * 0.5 + swirl.x * 0.25, swirl.y * 0.2) * speed;
  float phase = fract(uTime / FLOW_CYCLE);
  float other = fract(phase + 0.5);
  vec2 spin = vec2(uTime * speed * 0.004, 0.0);
  vec4 a = texture2D(map, uv + spin - flow * phase * 0.05);
  vec4 b = texture2D(map, uv + spin - flow * other * 0.05);
  return mix(a, b, abs(1.0 - 2.0 * phase));
}
#endif

void main() {
  vec3 n = normalize(vDirection);
  vec3 N = normalize(vNormalWorld);
  float sunFacing = dot(N, uSun);
  float day = smoothstep(-0.2, 0.3, sunFacing);
  // Broad, soft variation only: a clean stylised surface, no gritty noise.
  float detail = snoise(n * 3.0) * 0.5 + 0.5;
  vec3 color;
  vec3 emit = vec3(0.0);

#if defined(TEXTURED)
  vec4 ground = uGas > 0.0 ? flowing(uMap, vUv, n, uGas) : texture2D(uMap, vUv);
  color = mix(uMid, ground.rgb, uReady);
  emit += uTint * 0.35 * uReady;
  #ifdef HAS_CLOUDS
    vec4 cloud = flowing(uClouds, vUv, n, uWind);
    float cover = cloud.a * uCloudOpacity * uReady;
    color = mix(color, cloud.rgb * uCloudTint, cover);
    emit += uCloudTint * cover * 0.12;
  #endif
  #ifdef HAS_LIGHTS
    // City lights come out after dark and twinkle a little.
    float twinkle = 0.85 + 0.15 * sin(uTime * 2.3 + snoise(n * 40.0) * 6.0);
    emit += uGlow * texture2D(uLights, vUv).r * (1.0 - day) * twinkle * 2.0 * uReady;
  #endif
#elif defined(KIND_OCEAN) || defined(KIND_CITY)
  float height = continent(n) + snoise(n * 4.0) * 0.06;
  float land = smoothstep(SEA_LEVEL, SEA_LEVEL + 0.03, height);
  vec3 sea = mix(uLow, uLow * 1.9, smoothstep(-0.6, SEA_LEVEL, height));
  vec3 ground = mix(uMid, uHigh, smoothstep(0.2, 0.75, height + detail * 0.25));
  color = mix(sea, ground, land);
  #ifdef KIND_OCEAN
    float shore = 1.0 - smoothstep(0.0, 0.05, abs(height - SEA_LEVEL));
    color = mix(color, uHigh, shore * 0.45);
    float clouds = smoothstep(0.35, 0.7, snoise(n * 2.2 + vec3(uTime * 0.012, 0.0, uTime * 0.006)));
    color = mix(color, vec3(1.0), clouds * 0.55);
  #else
    // Cities: a lattice of lights on land, blazing on the night side.
    // Sparse city lights that only come out after dark.
    float blocks = smoothstep(0.72, 0.8, snoise(n * 26.0) * 0.5 + 0.5);
    emit += uGlow * blocks * land * (1.0 - day) * 2.2;
  #endif
#elif defined(KIND_ICE)
  float bands = snoise(vec3(n.y * 4.0, n.x * 1.2, n.z * 1.2));
  color = mix(uMid, uHigh, smoothstep(-0.35, 0.45, bands + detail * 0.3));
  float crack = 1.0 - smoothstep(0.0, 0.025, abs(snoise(n * 2.6)));
  color = mix(color, uLow, crack * 0.8);
  emit += uGlow * crack * 0.5;
#elif defined(KIND_AURORA)
  float latitude = n.y + snoise(n * 1.8) * 0.12;
  float bands = sin(latitude * 12.0) * 0.5 + 0.5;
  color = mix(uLow, uMid, bands);
  color = mix(color, uHigh, smoothstep(0.75, 1.0, bands) * 0.6);
  float polar = smoothstep(0.45, 0.9, abs(n.y));
  float curtain = sin(uTime * 0.9 + n.x * 12.0 + n.z * 7.0) * 0.5 + 0.5;
  emit += uGlow * polar * curtain * 0.7;
#else
  // Crystal: dark rock split by glowing, slowly pulsing veins.
  color = mix(uLow, uMid, detail);
  float vein = 1.0 - smoothstep(0.0, 0.03, abs(snoise(n * 2.2)));
  float pulse = 0.75 + 0.25 * sin(uTime * 1.6 + detail * 9.0);
  color = mix(color, uHigh, smoothstep(0.6, 0.85, detail) * 0.4);
  emit += uGlow * vein * pulse * 0.9;
#endif

  float light = 0.34 + 0.8 * max(sunFacing, 0.0);
  color *= light;
  // Never pitch black: the night side keeps a faint wash of the atmosphere's colour.
  color += uAtmosphere * 0.07 * (1.0 - day);
  vec3 view = normalize(cameraPosition - vWorld);
  float fresnel = pow(1.0 - max(dot(N, view), 0.0), 2.5);
  color += uAtmosphere * fresnel * (0.25 + 0.6 * day);
  gl_FragColor = vec4(color + emit, 1.0);
}
`

const atmosphereVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

/**
 * Glow from how close each view ray passes to the planet: a soft limb from
 * space, and a hazy horizon from down on the surface.
 */
const atmosphereFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uCenter;
uniform vec3 uSun;
uniform float uRadius;
uniform float uOuter;
varying vec3 vWorld;

void main() {
  vec3 dir = normalize(vWorld - cameraPosition);
  float t = max(dot(uCenter - cameraPosition, dir), 0.0);
  vec3 closest = cameraPosition + dir * t - uCenter;
  float glow = 1.0 - smoothstep(uRadius, uOuter, length(closest));
  glow = pow(glow, 1.7);
  float lit = 0.3 + 0.7 * smoothstep(-0.35, 0.5, dot(normalize(closest), uSun));
  // Alpha tracks the glow: the canvas is transparent over the aurora backdrop.
  float strength = glow * lit;
  gl_FragColor = vec4(uColor * strength, strength);
}
`

const ringVertex = /* glsl */ `
varying float vRadius;
varying vec3 vWorld;
void main() {
  vRadius = length(position.xy);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const ringFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uInner;
uniform float uOuter;
uniform vec3 uCenter;
uniform float uPlanetRadius;
uniform vec3 uSun;
varying float vRadius;
varying vec3 vWorld;

void main() {
  float r = (vRadius - uInner) / (uOuter - uInner);
  float bands = 0.55 + 0.25 * sin(r * 42.0) + 0.2 * sin(r * 113.0 + 1.3);
  float gap = smoothstep(0.02, 0.06, abs(r - 0.62));
  float edges = smoothstep(0.0, 0.08, r) * smoothstep(1.0, 0.85, r);
  // The planet's shadow: is this point hidden from the sun behind the sphere?
  vec3 toPoint = vWorld - uCenter;
  float along = dot(toPoint, uSun);
  float offAxis = length(toPoint - uSun * along);
  float shadow = along < 0.0 ? smoothstep(uPlanetRadius * 0.9, uPlanetRadius * 1.05, offAxis) : 1.0;
  float alpha = bands * gap * edges * 0.6;
  gl_FragColor = vec4(uColor * (0.35 + 0.65 * shadow), alpha);
}
`

const moonFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSun;
uniform vec3 uCenter;
uniform vec3 uGlow;
uniform sampler2D uMap;
varying vec3 vNormalWorld;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vNormalWorld);
  // Sunlight wraps a little past the terminator, and the night side never goes black.
  float sun = clamp(dot(n, uSun) * 0.8 + 0.2, 0.0, 1.0);
  vec3 surface = texture2D(uMap, vUv).rgb * 1.4;
  vec3 lit = uColor * surface * (0.34 + 0.9 * sun);
  // Planetshine: the side facing the planet catches its glow.
  float facing = max(dot(n, normalize(uCenter - vWorld)), 0.0);
  lit += uGlow * surface * facing * 0.45;
  gl_FragColor = vec4(lit, 1.0);
}
`

export interface Planet {
  /** The planet's root: move this to place the whole system. */
  object: Group
  radius: number
  /** Where things stand on the ground: a child of `object` that does not spin. */
  surface: Group
  update(time: number, dt: number): void
  dispose(): void
}

/** Builds a planet, its atmosphere, optional rings and moons from a spec. */
export function createPlanet(spec: PlanetSpec): Planet {
  const { radius, surface: look } = spec
  const group = new Group()
  const surface = new Group()
  group.add(surface)
  const geometries: BufferGeometry[] = []
  const materials: Material[] = []
  const textures: Texture[] = []
  const loader = new TextureLoader()

  /** Loads a map; `onReady` runs once all maps requested before it have arrived. */
  let pending = 0
  const readyCallbacks: (() => void)[] = []
  const load = (url: string) => {
    pending++
    const texture = loader.load(
      url,
      () => {
        if (--pending === 0) for (const callback of readyCallbacks) callback()
      },
      undefined,
      (error) => console.error('Planet texture failed to load', url, error),
    )
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = RepeatWrapping
    texture.anisotropy = 4
    textures.push(texture)
    return texture
  }

  const painted = look.textures
  const defines: Record<string, string> = painted
    ? {
        TEXTURED: '',
        ...(painted.clouds && { HAS_CLOUDS: '' }),
        ...(painted.lights && { HAS_LIGHTS: '' }),
      }
    : { [KIND_DEFINES[look.kind]]: '' }
  const sphere = new SphereGeometry(radius, 128, 96)
  const surfaceMaterial = new ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    defines,
    uniforms: {
      uLow: { value: color(look.colors[0]) },
      uMid: { value: color(look.colors[1]) },
      uHigh: { value: color(look.colors[2]) },
      uAtmosphere: { value: color(look.atmosphere) },
      uGlow: { value: color(look.glow) },
      uSun: { value: SUN_DIRECTION },
      uTime: { value: 0 },
      ...(painted && {
        uMap: { value: load(`${TEXTURE_DIR}${painted.name}-surface.webp`) },
        uClouds: {
          value: painted.clouds ? load(`${TEXTURE_DIR}${painted.name}-clouds.webp`) : null,
        },
        uLights: {
          value: painted.lights ? load(`${TEXTURE_DIR}${painted.name}-lights.webp`) : null,
        },
        uTint: { value: color(painted.tint ?? '#000000') },
        uCloudTint: { value: color(painted.clouds?.tint ?? '#ffffff') },
        uCloudOpacity: { value: painted.clouds?.opacity ?? 0 },
        uGas: { value: painted.gas },
        uWind: { value: painted.clouds?.wind ?? 0 },
        uReady: { value: 0 },
      }),
    },
  })
  /** Eased toward by `uReady` so the maps fade in rather than pop. */
  let ready = 0
  if (painted) readyCallbacks.push(() => (ready = 1))
  geometries.push(sphere)
  materials.push(surfaceMaterial)
  surface.add(new Mesh(sphere, surfaceMaterial))

  const center = new Vector3()
  const shell = new SphereGeometry(radius * ATMOSPHERE_SCALE, 64, 48)
  const atmosphereMaterial = new ShaderMaterial({
    vertexShader: atmosphereVertex,
    fragmentShader: atmosphereFragment,
    uniforms: {
      uColor: { value: color(look.atmosphere).multiplyScalar(0.9) },
      uCenter: { value: center },
      uSun: { value: SUN_DIRECTION },
      uRadius: { value: radius },
      uOuter: { value: radius * ATMOSPHERE_SCALE },
    },
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  geometries.push(shell)
  materials.push(atmosphereMaterial)
  group.add(new Mesh(shell, atmosphereMaterial))

  let ringMaterial: ShaderMaterial | undefined
  if (spec.rings) {
    const { inner, outer, tilt } = spec.rings
    const ring = new RingGeometry(radius * inner, radius * outer, 160, 1)
    ringMaterial = new ShaderMaterial({
      vertexShader: ringVertex,
      fragmentShader: ringFragment,
      uniforms: {
        uColor: { value: color(spec.rings.color) },
        uInner: { value: radius * inner },
        uOuter: { value: radius * outer },
        uCenter: { value: center },
        uPlanetRadius: { value: radius },
        uSun: { value: SUN_DIRECTION },
      },
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    const mesh = new Mesh(ring, ringMaterial)
    mesh.rotation.set(Math.PI / 2 + tilt, 0, tilt * 0.6)
    geometries.push(ring)
    materials.push(ringMaterial)
    group.add(mesh)
  }

  const moonMap = spec.moons.length > 0 ? load(MOON_MAP) : null
  const moons = spec.moons.map((moon, i) => {
    const geometry = new SphereGeometry(moon.size, 32, 24)
    const material = new ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: moonFragment,
      uniforms: {
        uColor: { value: color(moon.color) },
        uSun: { value: SUN_DIRECTION },
        uCenter: { value: center },
        uGlow: { value: color(look.atmosphere) },
        uMap: { value: moonMap },
      },
    })
    geometries.push(geometry)
    materials.push(material)
    const mesh = new Mesh(geometry, material)
    group.add(mesh)
    return { mesh, ...moon, angle: i * 2.1 + 0.6, incline: 0.25 + i * 0.3 }
  })

  return {
    object: group,
    radius,
    surface,
    update(time, dt) {
      surfaceMaterial.uniforms.uTime!.value = time
      if (painted) {
        const shown = surfaceMaterial.uniforms.uReady!
        shown.value += (ready - shown.value) * (1 - Math.exp(-5 * dt))
      }
      group.getWorldPosition(center)
      for (const moon of moons) {
        moon.angle += moon.speed * dt
        moon.mesh.position.set(
          Math.cos(moon.angle) * moon.distance,
          Math.sin(moon.angle) * moon.distance * Math.sin(moon.incline),
          Math.sin(moon.angle) * moon.distance * Math.cos(moon.incline),
        )
      }
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      for (const texture of textures) texture.dispose()
    },
  }
}
