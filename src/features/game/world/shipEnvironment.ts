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

/**
 * A dark, space-coloured environment for the ship's metal to reflect:
 * deep violet all round with a few coloured glows, so the hull picks up
 * pink, teal and violet highlights instead of mirroring a bright white room.
 * Built once; only the ship uses it.
 */
export function createShipEnvironment(renderer: WebGLRenderer): Texture {
  const scene = new Scene()
  const disposables: { dispose(): void }[] = []

  const skyGeometry = new SphereGeometry(10, 16, 8)
  const skyMaterial = new MeshBasicMaterial({ color: new Color('#120c22'), side: BackSide })
  scene.add(new Mesh(skyGeometry, skyMaterial))
  disposables.push(skyGeometry, skyMaterial)

  const panel = new BoxGeometry(4, 4, 0.1)
  disposables.push(panel)
  for (const [color, brightness, [x, y, z]] of PANELS) {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(brightness) })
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
