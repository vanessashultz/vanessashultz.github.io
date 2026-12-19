import { gsap } from 'gsap'
import { Points, type BufferAttribute } from 'three'
import {
  allocatePoints,
  createPointGeometry,
  createPointMaterial,
  writeColor,
} from './pointMaterial'
import { seededRandom } from '../engine/random'
import { STAR_WHITE } from './starfield'

const CANVAS_WIDTH = 1024
const CANVAS_HEIGHT = 200
const SAMPLE_STEP = 2
const MAX_STARS = 5200
/** Width of the formed name in world units; the camera frames it from `createVoyage`. */
export const NAME_WORLD_WIDTH = 30

/** Rasterises text offscreen and returns the lit pixels as points centred on the origin. */
function sampleText(text: string, font: string): { x: number; y: number }[] {
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_WIDTH
  canvas.height = CANVAS_HEIGHT
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []

  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = font
  // Shrink a wide face to fit rather than letting fillText squash it.
  const fit = (CANVAS_WIDTH * 0.96) / ctx.measureText(text).width
  if (fit < 1)
    ctx.font = font.replace(/(\d+)px/, (_, px: string) => `${Math.floor(Number(px) * fit)}px`)
  ctx.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2)

  const { data } = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  const points: { x: number; y: number }[] = []
  for (let y = 0; y < CANVAS_HEIGHT; y += SAMPLE_STEP) {
    for (let x = 0; x < CANVAS_WIDTH; x += SAMPLE_STEP) {
      if ((data[(y * CANVAS_WIDTH + x) * 4 + 3] ?? 0) > 128) {
        points.push({ x: x - CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 - y })
      }
    }
  }
  return points
}

/** Picks an even subset so huge fonts never blow the star budget. */
function thin<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items
  const stride = items.length / max
  return Array.from({ length: max }, (_, i) => items[Math.floor(i * stride)]!)
}

export type NameFinale = Awaited<ReturnType<typeof createNameFinale>>

/**
 * The closing moment: scattered stars converge to spell her name. Stars start
 * at random positions and morph to their letter positions with one GSAP tween.
 */
export async function createNameFinale(name: string) {
  // The site's display face, so the finale matches the logo and hero.
  const font = '400 120px Michroma, sans-serif'
  await document.fonts.load(font).catch(() => undefined)

  const samples = thin(sampleText(name.toUpperCase(), font), MAX_STARS)
  const scale = NAME_WORLD_WIDTH / CANVAS_WIDTH
  const random = seededRandom(42)
  const count = samples.length

  const data = allocatePoints(count)
  const from = new Float32Array(count * 3)
  const to = new Float32Array(count * 3)
  samples.forEach(({ x, y }, i) => {
    // Jitter off the sampling grid so the letters read as stars, not an LED panel.
    const jitter = () => (random() - 0.5) * SAMPLE_STEP * 0.3 * scale
    to.set([x * scale + jitter(), y * scale + jitter(), (random() - 0.5) * 0.6], i * 3)
    const angle = random() * Math.PI * 2
    const radius = 14 + random() * 30
    from.set([Math.cos(angle) * radius, Math.sin(angle) * radius, -random() * 40], i * 3)
    writeColor(data.colors, i, STAR_WHITE)
    // Many small stars, so the letters read as solid light rather than dots.
    data.sizes[i] = 1.5 + random() * random() * 2
    data.phases[i] = random() * Math.PI * 2
  })
  data.positions.set(from)

  const geometry = createPointGeometry(data)
  const material = createPointMaterial({ opacity: 0, twinkle: 0.6, glow: 1.2 })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  points.visible = false

  const position = geometry.getAttribute('position') as BufferAttribute
  const morph = { t: 0 }

  return {
    object: points,
    material,

    play(): Promise<void> {
      points.visible = true
      return new Promise((resolve) => {
        gsap
          .timeline({ onComplete: resolve })
          .to(material.uniforms.uOpacity!, { value: 1, duration: 1 })
          .to(
            morph,
            {
              t: 1,
              duration: 3.2,
              ease: 'expo.inOut',
              onUpdate: () => {
                // Per-star delay from its index gives the letters a shimmering arrival.
                for (let i = 0; i < count * 3; i++) {
                  const k = gsap.utils.clamp(0, 1, morph.t * 1.25 - (Math.floor(i / 3) % 97) / 388)
                  data.positions[i] = from[i]! + (to[i]! - from[i]!) * k
                }
                position.needsUpdate = true
              },
            },
            0,
          )
      })
    },

    update(time: number) {
      material.uniforms.uTime!.value = time
    },

    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
