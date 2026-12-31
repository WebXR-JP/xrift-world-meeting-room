import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BOOTH, BOOTHS, type Booth } from '../../booths'
import { ACCENTS, COLORS, TOWER } from '../../constants'
import { MUG, NOTEBOOK, SUCCULENT, toContacts } from '../../deskItems'
import {
  createContacts,
  createLightPool,
  mergeParts,
  type Part,
  placeContacts,
  placeParts,
} from '../../geometry'
import { createLettering } from '../../lettering'
import { at, degrees } from '../../polar'
import { SURFACES } from '../../surfaces'
import { SCREEN } from './constants'
import { LENGTH, MIDDLE, placeAt } from './dividers'

const TABLE = {
  height: 0.72,
  thickness: 0.036,
  /** 席の境目から机のふちまで。座面の前の端に少しかぶせる */
  fromDivider: 0.7,
  corner: 0.07,
  bevel: 0.01,
} as const
const GRAIN = [1 / SURFACES.grain.tileSize, 1 / SURFACES.grain.tileSize] as const

/** 机の真ん中の角度 */
const ANGLES = BOOTHS.map(({ from, to }) => (from + to) / 2)

/** 窓の側が少し広い、角を丸めた天板。原点は床の上の真ん中で、-z が窓 */
const createTop = () => {
  const { bevel, corner, height, thickness, fromDivider } = TABLE
  const end = (LENGTH - 0.03) / 2 - bevel
  const getHalf = (z: number) => (MIDDLE - z) * Math.sin(BOOTH.width / 2) - fromDivider - bevel
  const corners = [
    [-end, -getHalf(-end)],
    [end, -getHalf(end)],
    [end, getHalf(end)],
    [-end, getHalf(-end)],
  ].map(([x, y]) => new Vector2(x, y))
  const shape = new Shape()
  corners.forEach((point, index) => {
    const toward = (other: Vector2) => other.clone().sub(point).setLength(corner).add(point)
    const start = toward(corners[(index + 3) % 4])
    const finish = toward(corners[(index + 1) % 4])
    if (index === 0) shape.moveTo(start.x, start.y)
    else shape.lineTo(start.x, start.y)
    shape.quadraticCurveTo(point.x, point.y, finish.x, finish.y)
  })
  // 木目が長い辺に沿うよう、横長に作ってから回す
  return new ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  })
    .rotateX(-Math.PI / 2)
    .rotateY(-Math.PI / 2)
    .translate(0, height - thickness + bevel, 0)
}

export const TABLE_TOPS = mergeParts(
  ANGLES.flatMap((angle, index) =>
    placeAt(
      [
        {
          geometry: createTop(),
          color: COLORS.maple,
          uvScale: GRAIN,
          uvShift: [index * 0.23, index * 0.47],
        },
      ],
      angle,
    ),
  ),
)

const LEGS: Part[] = [
  {
    geometry: new CylinderGeometry(0.036, 0.036, TABLE.height - TABLE.thickness, 18),
    color: COLORS.frame,
    position: [0, (TABLE.height - TABLE.thickness) / 2, 0],
  },
  {
    geometry: new CylinderGeometry(0.25, 0.26, 0.018, 32),
    color: COLORS.frame,
    position: [0, 0.02, 0],
  },
]

/** 立てかけたメニュー。原点は天板の上 */
const MENU: Part[] = [
  {
    geometry: new BoxGeometry(0.17, 0.028, 0.062),
    color: COLORS.walnut,
    position: [0, 0.014, 0],
  },
  ...[ACCENTS.rust, '#efe8da'].map(
    (color, index): Part => ({
      geometry: new BoxGeometry(0.145, 0.21, 0.005),
      color,
      position: [0, 0.122, (index - 0.5) * 0.02],
      rotation: [(0.5 - index) * 0.1, 0, 0],
    }),
  ),
]
const SETTINGS: Part[][] = [[...MUG, ...SUCCULENT], NOTEBOOK, [...MUG, ...NOTEBOOK]]
/** 机の小物は仕事の机に合わせて端に寄せてあるので、狭い机の真ん中へ寄せる */
const toMiddle = (parts: Part[]) =>
  parts.map((part): Part => {
    const [x, y, z] = part.position ?? [0, 0, 0]
    return { ...part, position: [x + 0.24, y, z + 0.34] }
  })
/** 天板の上の小物。メニューは窓ぎわに立てる */
const getItems = (index: number) =>
  placeParts(
    [...placeParts(MENU, [0, 0, -0.7], [0, 0, 0]), ...toMiddle(SETTINGS[index])],
    [0, TABLE.height, 0],
    [0, 0, 0],
  )

/** 机の上の低いランプ */
const LAMP = { radius: 0.2, height: 0.17, bottom: 1.8 } as const
const SHADE = new LatheGeometry(
  [
    [1, 0],
    [0.99, 0.08],
    [0.9, 0.4],
    [0.68, 0.74],
    [0.34, 0.96],
    [0.12, 1],
    [0.1, 1.28],
    [0, 1.28],
  ].map(([radius, y]) => new Vector2(radius * LAMP.radius, y * LAMP.height)),
  36,
)
const LAMP_PARTS: Part[] = [
  { geometry: SHADE, color: '#3d5449', position: [0, LAMP.bottom, 0] },
  {
    geometry: new CylinderGeometry(0.004, 0.004, TOWER.height - LAMP.bottom - 0.2, 6),
    color: COLORS.frame,
    position: [0, (TOWER.height + LAMP.bottom + 0.2) / 2, 0],
  },
]

/** 席の番号。敷物の、通路の側の端に書く */
const NUMBER = { height: 0.15, distance: 0.12, y: 0.017 } as const
const createNumber = (index: number): Part => ({
  geometry: createLettering(`${index + 1}`, NUMBER.height, 'bold', 'center'),
  color: '#d9d4c8',
  position: [0, NUMBER.y, MIDDLE - BOOTHS[index].inner - NUMBER.distance],
  rotation: [-Math.PI / 2, 0, 0],
})

export const BOOTH_ITEMS = mergeParts(
  ANGLES.flatMap((angle, index) =>
    placeAt([...LEGS, ...LAMP_PARTS, ...getItems(index), createNumber(index)], angle),
  ),
  { isPlain: true },
)

export const BOOTH_CONTACTS = createContacts(
  ANGLES.flatMap((angle, index) =>
    placeContacts(toContacts(getItems(index)), at(MIDDLE, angle), angle),
  ),
  TABLE.height + 0.002,
)

/** かさの中の明かり */
export const LAMP_GLOWS = mergeParts(
  ANGLES.flatMap((angle) =>
    placeAt(
      [
        {
          geometry: new CircleGeometry(LAMP.radius - 0.004, 32).rotateX(Math.PI / 2),
          color: '#fff1d6',
          position: [0, LAMP.bottom + 0.012, 0],
        },
      ],
      angle,
    ),
  ),
  { isPlain: true },
)

/** ランプの下の、机の上に落ちる光。夜だけ見せる */
export const LAMP_POOLS = mergeGeometries(
  ANGLES.map((angle) =>
    createLightPool([1.3, 1.9], TABLE.height + 0.004)
      .rotateY(-angle)
      .translate(...at(MIDDLE, angle)),
  ),
)

/** ベンチも机も、上に登れない 1 つの箱にする */
export const getCollider = ({ from, to }: Booth) => ({
  inner: BOOTH.inner - 0.03,
  outer: BOOTH.outer + 0.03,
  from: from - degrees(0.2),
  to: to + degrees(0.2),
  bottom: 0,
  top: SCREEN.top,
})
