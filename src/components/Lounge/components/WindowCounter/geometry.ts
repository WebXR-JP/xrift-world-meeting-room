import { BoxGeometry, CylinderGeometry, LatheGeometry, PlaneGeometry, Vector2 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createArcBox } from '../../../../arcs'
import { COLORS, TOWER } from '../../../../constants'
import { BOOKS, MUG, NOTEBOOK, SUCCULENT, toContacts } from '../../../../deskItems'
import {
  type Contact,
  createContacts,
  mergeParts,
  type Part,
  placeContacts,
  placeParts,
} from '../../../../geometry'
import { at, degrees } from '../../../../polar'
import type { Sector } from '../../../../rooms'
import { SURFACES } from '../../../../surfaces'

/** 窓に沿った長い机。奥の端は窓台の上へ少しかぶせる。建物の中心からの距離 */
export const COUNTER = {
  inner: TOWER.glazing - 0.98,
  outer: TOWER.glazing - 0.32,
  top: 0.73,
  thickness: 0.036,
} as const
const MIDDLE = (COUNTER.inner + COUNTER.outer) / 2

/** 真後ろ（180 度）から左右へ、同じ割り付けを鏡写しにする */
const mirror = (angle: number) => [angle, 360 - angle]
export const COUNTERS: readonly Sector[] = [
  { from: degrees(143.6), to: degrees(174.9) },
  { from: degrees(185.1), to: degrees(216.4) },
]
/** 157.5 度に柱が立つので、その左右で席を分ける */
const PITCH = 3.4
const PLACES = [
  ...[3, 2, 1, 0].map((step) => 155.4 - step * PITCH),
  ...[0, 1, 2, 3, 4].map((step) => 159.6 + step * PITCH),
]
/** 席の角度 */
export const SEAT_ANGLES = PLACES.flatMap(mirror)
  .sort((a, b) => a - b)
  .map(degrees)
/** 椅子を置く所の、建物の中心からの距離 */
export const CHAIR_DISTANCE = COUNTER.inner - 0.24

/** 板の継ぎ目。席と席の間に入れる */
const JOINTS = [
  143.6,
  ...PLACES.slice(1).map((place, index) => (place + PLACES[index]) / 2),
  174.9,
].map(degrees)
/** 時計回りの側と、鏡写しにした側の、板 1 枚ずつの範囲 */
const BOARDS: Sector[] = JOINTS.slice(1).flatMap((to, index) => [
  { from: JOINTS[index], to },
  { from: Math.PI * 2 - to, to: Math.PI * 2 - JOINTS[index] },
])
const GAP = 0.00012

export const COUNTER_TOP = mergeParts(
  BOARDS.map(({ from, to }, index) => ({
    geometry: createArcBox({
      inner: COUNTER.inner,
      outer: COUNTER.outer,
      from: from + GAP,
      to: to - GAP,
      bottom: COUNTER.top - COUNTER.thickness,
      top: COUNTER.top,
      tileSize: SURFACES.grain.tileSize,
      radialTile: { angle: SURFACES.grain.tileSize / MIDDLE, depth: SURFACES.grain.tileSize },
    }),
    color: COLORS.maple,
    uvShift: [index * 0.37, index * 0.21],
  })),
)

const box = (width: number, height: number, depth: number) => new BoxGeometry(width, height, depth)

/** 机を支える薄い板。正面からは細い線に見える */
const FIN = { thickness: 0.014, inset: 0.1 } as const
const createFin = (angle: number): Part => ({
  geometry: createArcBox({
    inner: COUNTER.inner + FIN.inset,
    outer: COUNTER.outer - 0.1,
    from: angle - FIN.thickness / 2 / MIDDLE,
    to: angle + FIN.thickness / 2 / MIDDLE,
    bottom: 0,
    top: COUNTER.top - COUNTER.thickness,
  }),
  color: COLORS.frame,
})
/** 端の板は、机の端から少し内側に立てる */
const FINS = COUNTERS.flatMap(({ from, to }) => {
  const inside = JOINTS.flatMap((joint) => [joint, Math.PI * 2 - joint]).filter(
    (joint) => joint > from + 0.02 && joint < to - 0.02,
  )
  return [from + 0.012, ...inside.filter((_, index) => index % 2 === 0), to - 0.012]
}).map(createFin)

/** 開いたノートパソコン。原点は天板の上で、+z が座る人の側 */
const LAPTOP = { width: 0.31, depth: 0.215, lid: 0.2, z: 0.02, tilt: -0.3 } as const
const LAPTOP_BASE: Part[] = [
  {
    geometry: new RoundedBoxGeometry(LAPTOP.width, 0.014, LAPTOP.depth, 2, 0.005),
    color: '#aeb1b4',
    position: [0, 0.008, LAPTOP.z + LAPTOP.depth / 2],
  },
  {
    geometry: box(LAPTOP.width - 0.04, 0.001, 0.095),
    color: '#26282b',
    position: [0, 0.0155, LAPTOP.z + 0.075],
  },
  {
    geometry: box(0.1, 0.001, 0.06),
    color: '#9da0a3',
    position: [0, 0.0155, LAPTOP.z + 0.17],
  },
]
/** 画面の側。原点は蝶番の所 */
const onLid = (parts: Part[]) => placeParts(parts, [0, 0.014, LAPTOP.z], [LAPTOP.tilt, 0, 0])
const LID = onLid([
  {
    geometry: new RoundedBoxGeometry(LAPTOP.width, LAPTOP.lid, 0.008, 2, 0.003),
    color: '#aeb1b4',
    position: [0, LAPTOP.lid / 2, -0.004],
  },
])
const SCREENS = [
  { background: '#1f2733', lines: ['#7fd6a4', '#8fb7e8', '#d8d3c6', '#e0a878'] },
  { background: '#eceff0', lines: ['#9aa5b0', '#b9c1c8', '#cc9678', '#9aa5b0'] },
] as const
const LINE_WIDTHS = [0.15, 0.1, 0.18, 0.12, 0.07]
const createScreen = (seed: number) => {
  const { background, lines } = SCREENS[seed % SCREENS.length]
  return onLid([
    {
      geometry: box(LAPTOP.width - 0.02, LAPTOP.lid - 0.022, 0.001),
      color: background,
      position: [0, LAPTOP.lid / 2 + 0.002, 0.0008],
    },
    ...LINE_WIDTHS.map((_, index): Part => {
      const width = LINE_WIDTHS[(index + seed) % LINE_WIDTHS.length]
      return {
        geometry: box(width, 0.007, 0.001),
        color: lines[(index + seed) % lines.length],
        position: [-0.115 + width / 2, 0.16 - index * 0.026, 0.0018],
      }
    }),
  ])
}

/** 席と席の間に置く、小さな灯り。原点は天板の上 */
const LAMP = { height: 0.27, shade: 0.085 } as const
const LAMP_STAND: Part[] = [
  {
    geometry: new CylinderGeometry(0.052, 0.055, 0.014, 28),
    color: COLORS.brass,
    position: [0, 0.007, 0],
  },
  {
    geometry: new CylinderGeometry(0.006, 0.006, LAMP.height - 0.05, 10),
    color: COLORS.brass,
    position: [0, (LAMP.height - 0.05) / 2, 0],
  },
]
/** きのこの形のかさ */
const SHADE = new LatheGeometry(
  [
    [0.012, 0],
    [0.9, 0],
    [1, 0.06],
    [0.96, 0.28],
    [0.8, 0.56],
    [0.5, 0.8],
    [0, 0.9],
  ].map(([radius, y]) => new Vector2(radius * LAMP.shade, y * LAMP.shade)),
  28,
)
const LAMP_SHADE: Part[] = [
  { geometry: SHADE, color: '#ffecd0', position: [0, LAMP.height - 0.075, 0] },
]

/** 電源の口のふた */
const OUTLET: Part[] = [
  {
    geometry: new RoundedBoxGeometry(0.2, 0.006, 0.06, 1, 0.002),
    color: COLORS.frame,
    position: [0, 0.002, -0.2],
  },
]

/** 席ごとの物。空いている席も残して、だれでも座れるように見せる */
const HAS_LAPTOP = (index: number) => index % 3 === 1
const BELONGINGS: Part[][] = [[], MUG, NOTEBOOK, [], SUCCULENT, BOOKS, MUG, [], NOTEBOOK, SUCCULENT]
const getItems = (index: number) => [
  ...BELONGINGS[index % BELONGINGS.length],
  ...(HAS_LAPTOP(index) ? LAPTOP_BASE : []),
]

/** 天板の上の部品を、その角度の所へ置く */
const placeOnCounter = (parts: Part[], angle: number, distance: number = MIDDLE) =>
  placeParts(parts, at(distance, angle, COUNTER.top), [0, -angle, 0])

/** 灯りは窓の側に寄せ、2 席に 1 つ置く */
const LAMP_DISTANCE = COUNTER.outer - 0.14
const LAMP_ANGLES = [150.3, 161.3, 168.1].flatMap(mirror).map(degrees)

export const COUNTER_ITEMS = mergeParts(
  [
    ...FINS,
    ...SEAT_ANGLES.flatMap((angle, index) =>
      placeOnCounter([...OUTLET, ...getItems(index), ...(HAS_LAPTOP(index) ? LID : [])], angle),
    ),
    ...LAMP_ANGLES.flatMap((angle) => placeOnCounter(LAMP_STAND, angle, LAMP_DISTANCE)),
  ],
  { isPlain: true },
)
export const COUNTER_CONTACTS = createContacts(
  [
    ...SEAT_ANGLES.flatMap((angle, index) =>
      placeContacts(toContacts(getItems(index)), at(MIDDLE, angle), angle),
    ),
    ...LAMP_ANGLES.map((angle): Contact => {
      const [x, , z] = at(LAMP_DISTANCE, angle)
      return { center: [x, z], size: [0.11, 0.11], isRound: true }
    }),
  ],
  COUNTER.top + 0.002,
)
export const COUNTER_SCREENS = mergeParts(
  SEAT_ANGLES.flatMap((angle, index) =>
    HAS_LAPTOP(index) ? placeOnCounter(createScreen(Math.floor(index / 3)), angle) : [],
  ),
  { isPlain: true },
)
export const COUNTER_LAMPS = mergeParts(
  LAMP_ANGLES.flatMap((angle) => placeOnCounter(LAMP_SHADE, angle, LAMP_DISTANCE)),
  {
    isPlain: true,
    // 中の電球に近い、かさの下のふちほど明るい
    getLight: (y) => 1 - ((y - COUNTER.top - LAMP.height + 0.075) / LAMP.shade) * 0.34,
  },
)

/** 灯りの下の、天板に落ちる光 */
const POOL_SIZE = 0.8
export const COUNTER_POOLS = mergeGeometries(
  LAMP_ANGLES.map((angle) => {
    const pool = new PlaneGeometry(POOL_SIZE, POOL_SIZE)
      .rotateX(-Math.PI / 2)
      .translate(...at(LAMP_DISTANCE, angle, COUNTER.top + 0.004))
    // にじむ模様は uv1 で位置を決める
    return pool.setAttribute('uv1', pool.getAttribute('uv'))
  }),
)
