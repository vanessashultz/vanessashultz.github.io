import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Landmark } from '../planets'
import { GLYPHS } from './glyphPaths'

const SIZE = 128

/**
 * Draws a glyph white on transparent, with a soft halo, for an additive
 * sprite to tint. One texture per kind, shared by every outpost that uses it.
 */
export function glyphTexture(kind: Landmark): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (context) {
    const scale = SIZE / 32
    // A 24-unit icon centred in a 32-unit square leaves room for the halo.
    context.setTransform(scale, 0, 0, scale, 4 * scale, 4 * scale)
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = '#fff'
    const path = new Path2D(GLYPHS[kind])
    context.shadowColor = 'rgba(255,255,255,0.9)'
    context.shadowBlur = 10
    context.lineWidth = 1.6
    context.stroke(path)
    context.shadowBlur = 0
    context.stroke(path)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
