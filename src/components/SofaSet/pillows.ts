import { PlaneGeometry } from 'three'
import { createContacts, mergeParts } from '../../geometry'
import { WEAVE } from './sofa'

const PILLOW = { width: 0.46, height: 0.42, thickness: 0.17 } as const

/** 真ん中がふくらみ、ふちが薄いクッションの片面。角はとがらせ、辺は少し内へ引っ込める */
const createPillowSide = (facing: 1 | -1) => {
  const side = new PlaneGeometry(2, 2, 10, 10)
  const position = side.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const [u, v] = [position.getX(i), position.getY(i)]
    const puff = ((1 - u ** 4) * (1 - v ** 4)) ** 0.6
    position.setXYZ(
      i,
      (facing * u * (1 - 0.09 * (1 - v * v)) * PILLOW.width) / 2,
      (v * (1 - 0.09 * (1 - u * u)) * PILLOW.height) / 2,
      (facing * puff * PILLOW.thickness) / 2,
    )
  }
  side.computeVertexNormals()
  return side
}
const PILLOW_SIDES = ([1, -1] as const).map(createPillowSide)
const createPillow = (color: string) =>
  mergeParts(
    PILLOW_SIDES.map((geometry) => ({
      geometry,
      color,
      uvScale: [PILLOW.width * WEAVE[0], PILLOW.height * WEAVE[1]] as const,
    })),
  )
/** ソファのクッション。黒い影に沈まないよう、差し色より明るくする */
export const PILLOWS = {
  mustard: createPillow('#cf9f45'),
  teal: createPillow('#4a8a82'),
  rust: createPillow('#c06a4a'),
  blue: createPillow('#5a82bd'),
} as const
/** クッションの下の陰。原点は座面の真ん中 */
export const PILLOW_PLACE = [0.18, 0.2, 0.24] as const
export const PILLOW_CONTACT = createContacts(
  [{ center: [PILLOW_PLACE[0], PILLOW_PLACE[2]], size: [PILLOW.width - 0.12, 0.05], yaw: 0 }],
  0.004,
  { reach: 0.1, darkest: 0.5 },
)

export type PillowColor = keyof typeof PILLOWS
