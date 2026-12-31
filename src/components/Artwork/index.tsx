import { BoxGeometry, CircleGeometry, PlaneGeometry, RingGeometry } from 'three'
import { ACCENTS, COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { MATERIALS } from '../../materials'

const SIZE = { width: 1.12, height: 1.5, frame: 0.028, depth: 0.03 } as const

const HALF = Math.PI
const QUARTER = Math.PI / 2
const disc = (radius: number, start = 0, length = Math.PI * 2) =>
  new CircleGeometry(radius, 48, start, length)
const ring = (radius: number, width: number, start = 0, length = Math.PI * 2) =>
  new RingGeometry(radius - width, radius, 56, 1, start, length)

interface Shape {
  geometry: Part['geometry']
  color: string
  at: readonly [number, number]
}

/** 丸と線だけの絵。後に書いた形ほど手前に重なる */
const PICTURES = {
  sunrise: {
    paper: '#efe8da',
    shapes: [
      { geometry: disc(0.33), color: ACCENTS.rust, at: [0.06, 0.29] },
      { geometry: disc(0.34, HALF, HALF), color: ACCENTS.teal, at: [0, -0.06] },
      { geometry: ring(0.41, 0.014, HALF, HALF), color: COLORS.frame, at: [0, -0.06] },
      { geometry: ring(0.47, 0.014, HALF, HALF), color: COLORS.frame, at: [0, -0.06] },
      { geometry: new PlaneGeometry(0.94, 0.012), color: COLORS.frame, at: [0, -0.06] },
    ],
  },
  tide: {
    paper: '#e7e2d6',
    shapes: [
      { geometry: disc(0.62, 0, QUARTER), color: ACCENTS.sage, at: [-0.42, -0.6] },
      { geometry: disc(0.46, QUARTER, QUARTER), color: '#33475c', at: [0.42, -0.6] },
      { geometry: disc(0.15), color: ACCENTS.mustard, at: [0.2, 0.36] },
      { geometry: ring(0.24, 0.012), color: COLORS.frame, at: [0.2, 0.36] },
    ],
  },
  arches: {
    paper: '#f0e9dd',
    shapes: [
      ...[0.42, 0.3, 0.18].flatMap((radius, index): Shape[] => {
        const color = [ACCENTS.rust, '#d8b48f', '#33475c'][index]
        return [
          { geometry: disc(radius, 0, HALF), color, at: [0, 0.04] },
          { geometry: new PlaneGeometry(radius * 2, 0.56), color, at: [0, -0.24] },
        ]
      }),
      { geometry: disc(0.07), color: ACCENTS.mustard, at: [-0.36, 0.52] },
    ],
  },
  orbit: {
    paper: '#2c3740',
    shapes: [
      { geometry: ring(0.44, 0.01), color: '#d9cdb8', at: [0, 0] },
      { geometry: ring(0.31, 0.01), color: '#d9cdb8', at: [0, 0] },
      { geometry: disc(0.17), color: '#d9a04a', at: [0, 0] },
      { geometry: disc(0.055), color: '#efe8da', at: [0.31, 0.31] },
      { geometry: disc(0.035), color: ACCENTS.rust, at: [-0.29, -0.11] },
    ],
  },
} as const satisfies Record<string, { paper: string; shapes: readonly Shape[] }>

export type PictureName = keyof typeof PICTURES

const createPicture = ({ paper, shapes }: { paper: string; shapes: readonly Shape[] }) => {
  const { width, height, frame, depth } = SIZE
  return mergeParts(
    [
      {
        geometry: new BoxGeometry(width, height, depth),
        color: COLORS.walnut,
        position: [0, 0, depth / 2],
      },
      {
        geometry: new PlaneGeometry(width - frame * 2, height - frame * 2),
        color: paper,
        position: [0, 0, depth + 0.001],
      },
      ...shapes.map(
        ({ geometry, color, at: [x, y] }, layer): Part => ({
          geometry,
          color,
          position: [x, y, depth + 0.003 + layer * 0.002],
        }),
      ),
    ],
    { isPlain: true },
  )
}

const GEOMETRIES = Object.fromEntries(
  Object.entries(PICTURES).map(([name, picture]) => [name, createPicture(picture)]),
) as Record<PictureName, ReturnType<typeof createPicture>>

interface Props {
  picture: PictureName
  position: [number, number, number]
}

/** 壁に掛けた絵。原点は、壁に付く面の真ん中 */
export const Artwork = ({ picture, position }: Props) => (
  <mesh geometry={GEOMETRIES[picture]} material={MATERIALS.painted} position={position} />
)
