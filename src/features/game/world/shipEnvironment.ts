import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three'

/** Soft glows around the ship, in the site palette: [colour, brightness, direction]. */
const PANELS: [string, number, [number, number, number]][] = [
  ['#ff2e87', 1.6, [-1, 0.4, 0.6]],
  ['#2ed4d1', 1.4, [1, 0.6, -0.4]],
  ['#b84dff', 1.2, [0.2, -1, 0.3]],
  ['#fff4ec', 1.0, [0.3, 1, 0.5]],
]

export interface EnvironmentOptions {
  /** The colour all round, between the glows. */
  sky?: string
  /** Scales every glow. */
  brightness?: number
  /** Glow panel size: bigger panels give broader, softer highlights. */
  panelSize?: number
}

/**
 * A space-coloured environment for metal to reflect: violet all round with a
 * few coloured glows, so surfaces pick up pink, teal and violet highlights
 * instead of mirroring a bright white room. The defaults are dark, for the
 * crystals and stardust; the ship asks for a brighter one. Build each once.
 */
export function createShipEnvironment(
  renderer: WebGLRenderer,
  { sky = '#120c22', brightness = 1, panelSize = 4 }: EnvironmentOptions = {},
): Texture {
  const scene = new Scene()
  const disposables: { dispose(): void }[] = []

  const skyGeometry = new SphereGeometry(10, 16, 8)
  const skyMaterial = new MeshBasicMaterial({ color: new Color(sky), side: BackSide })
  scene.add(new Mesh(skyGeometry, skyMaterial))
  disposables.push(skyGeometry, skyMaterial)

  const panel = new BoxGeometry(panelSize, panelSize, 0.1)
  disposables.push(panel)
  for (const [color, glow, [x, y, z]] of PANELS) {
    const material = new MeshBasicMaterial({
      color: new Color(color).multiplyScalar(glow * brightness),
    })
    const mesh = new Mesh(panel, material)
    mesh.position.set(x, y, z).normalize().multiplyScalar(8)
    mesh.lookAt(0, 0, 0)
    scene.add(mesh)
    disposables.push(material)
  }

  const pmrem = new PMREMGenerator(renderer)
  const texture = pmrem.fromScene(scene, 0.04).texture
  pmrem.dispose()
  for (const item of disposables) item.dispose()
  return texture
}
