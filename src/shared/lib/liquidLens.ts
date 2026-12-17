export interface LensShape {
  width: number
  height: number
  /** Corner radius, clamped to half the shorter side (so a pill stays a pill). */
  radius: number
  /** How far in from the edge the glass curves, in the same units. */
  bezel: number
}

/**
 * Where a point inside a rounded rectangle samples its backdrop from, as a unit
 * offset (dx, dy) in -1..1. Flat in the middle; across the bezel the glass bends
 * light so the rim shows what lies further inside, like the edge of a thick lens.
 */
export function lensOffset(x: number, y: number, shape: LensShape): [number, number] {
  const { width, height, bezel } = shape
  const radius = Math.min(shape.radius, width / 2, height / 2)
  const cx = width / 2
  const cy = height / 2
  const qx = Math.abs(x - cx) - (cx - radius)
  const qy = Math.abs(y - cy) - (cy - radius)

  // Signed distance to the rounded edge (negative inside) and the outward normal.
  let distance: number
  let nx: number
  let ny: number
  if (qx > 0 && qy > 0) {
    const length = Math.hypot(qx, qy) || 1
    distance = length - radius
    nx = qx / length
    ny = qy / length
  } else {
    distance = Math.max(qx, qy) - radius
    nx = qx > qy ? 1 : 0
    ny = qx > qy ? 0 : 1
  }

  const depth = -distance
  if (depth <= 0 || depth >= bezel) return [0, 0]
  // Steepest at the very rim, easing to flat where the bezel meets the face.
  const strength = (1 - depth / bezel) ** 2
  return [-nx * Math.sign(x - cx) * strength, -ny * Math.sign(y - cy) * strength]
}

/**
 * Paints the displacement map for `feDisplacementMap`: red carries dx, green dy,
 * and 128 means "no shift". Drawn at a fraction of the element's size; the filter
 * stretches it back up, and the bezel is smooth enough that nobody can tell.
 */
export function paintLensMap(canvas: HTMLCanvasElement, shape: LensShape, scale = 0.5) {
  const width = Math.max(1, Math.round(shape.width * scale))
  const height = Math.max(1, Math.round(shape.height * scale))
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return
  const image = context.createImageData(width, height)
  const { data } = image
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const [dx, dy] = lensOffset((column + 0.5) / scale, (row + 0.5) / scale, shape)
      const index = (row * width + column) * 4
      data[index] = 128 + dx * 127
      data[index + 1] = 128 + dy * 127
      data[index + 2] = 128
      data[index + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
}
