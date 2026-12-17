import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  Group,
  Mesh,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type BufferGeometry,
} from 'three'
import type { PlanetSpec, SurfaceKind } from '../planets'
import { NOISE_GLSL } from './noise.glsl'
import { CONTINENT_GLSL } from './terrain'

/** Where the light comes from, in world space; shared with the scene's lights. */
export const SUN_DIRECTION = new Vector3(0.55, 0.45, 0.7).normalize()

/** The atmosphere shell's radius as a multiple of the planet's. */
const ATMOSPHERE_SCALE = 1.28

const color = (value: string) => new Color(value)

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

void main() {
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

${NOISE_GLSL}
${CONTINENT_GLSL}

void main() {
  vec3 n = normalize(vDirection);
  vec3 N = normalize(vNormalWorld);
  float sunFacing = dot(N, uSun);
  float day = smoothstep(-0.2, 0.3, sunFacing);
  // Broad, soft variation only: a clean stylised surface, no gritty noise.
  float detail = snoise(n * 3.0) * 0.5 + 0.5;
  vec3 color;
  vec3 emit = vec3(0.0);

#if defined(KIND_OCEAN) || defined(KIND_CITY)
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
varying vec3 vDirection;
varying vec3 vNormalWorld;
varying vec3 vWorld;
${NOISE_GLSL}
void main() {
  vec3 n = normalize(vDirection);
  float craters = fbm(n * 4.0) * 0.5 + 0.5;
  float light = 0.12 + 0.95 * max(dot(normalize(vNormalWorld), uSun), 0.0);
  gl_FragColor = vec4(uColor * (0.65 + craters * 0.5) * light, 1.0);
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

  const sphere = new SphereGeometry(radius, 128, 96)
  const surfaceMaterial = new ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    defines: { [KIND_DEFINES[look.kind]]: '' },
    uniforms: {
      uLow: { value: color(look.colors[0]) },
      uMid: { value: color(look.colors[1]) },
      uHigh: { value: color(look.colors[2]) },
      uAtmosphere: { value: color(look.atmosphere) },
      uGlow: { value: color(look.glow) },
      uSun: { value: SUN_DIRECTION },
      uTime: { value: 0 },
    },
  })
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

  const moons = spec.moons.map((moon, i) => {
    const geometry = new SphereGeometry(moon.size, 32, 24)
    const material = new ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: moonFragment,
      uniforms: { uColor: { value: color(moon.color) }, uSun: { value: SUN_DIRECTION } },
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
    },
  }
}
