import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLORS, TOWER } from '../../../../constants'
import { BOOKS, MUG, NOTEBOOK, PAPERS, SUCCULENT, toContacts } from '../../../../deskItems'
import {
  type Contact,
  createContacts,
  createLightPool,
  mergeParts,
  type Part,
  placeParts,
} from '../../../../geometry'
import { createRandom } from '../../../../random'
import { createBlade, createBroadLeaf } from '../../../Plant/foliage'
import { DESK, DESK_TOP_Y, ISLAND_WIDTH } from '../../constants'

/** 机 1 台の中での置き方。原点は天板の真ん中で、+z が座る人の側 */
const MONITOR = { width: 0.62, height: 0.36, y: 0.36, z: -0.2, thickness: 0.022 } as const
const SCREEN_Z = MONITOR.z + MONITOR.thickness / 2

const box = (width: number, height: number, depth: number) => new BoxGeometry(width, height, depth)

const MONITOR_PARTS: Part[] = [
  {
    geometry: new RoundedBoxGeometry(MONITOR.width, MONITOR.height, MONITOR.thickness, 2, 0.008),
    color: COLORS.frame,
    position: [0, MONITOR.y, MONITOR.z],
  },
  { geometry: box(0.05, 0.3, 0.02), color: COLORS.frame, position: [0, 0.16, MONITOR.z - 0.02] },
  { geometry: box(0.24, 0.012, 0.17), color: COLORS.frame, position: [0, 0.006, MONITOR.z] },
  { geometry: box(0.4, 0.016, 0.12), color: '#d9d8d3', position: [0, 0.008, 0.1] },
  {
    geometry: new SphereGeometry(1, 14, 8).scale(0.03, 0.016, 0.05),
    color: '#d9d8d3',
    position: [0.29, 0.012, 0.1],
  },
]

/** 机ごとに小物を変えて、同じ机のくり返しに見えないようにする */
const BELONGINGS: Part[][] = [
  [...MUG, ...BOOKS],
  [...SUCCULENT, ...PAPERS],
  NOTEBOOK,
  [...SUCCULENT, ...MUG],
  [...NOTEBOOK, ...BOOKS],
  [...MUG, ...PAPERS],
  PAPERS,
]

interface ScreenTheme {
  background: string
  side: string
  lines: readonly string[]
}

const THEMES: readonly ScreenTheme[] = [
  { background: '#1f2733', side: '#2a3544', lines: ['#7fd6a4', '#8fb7e8', '#d8d3c6', '#e0a878'] },
  { background: '#f3f4f2', side: '#d5dade', lines: ['#9aa5b0', '#b9c1c8', '#9aa5b0', '#c8ced3'] },
  { background: '#eef2f6', side: '#51698a', lines: ['#cc9678', '#79a19c', '#8799b0', '#e2c3b0'] },
]
const LINE_WIDTHS = [0.3, 0.2, 0.36, 0.26, 0.14, 0.32]

/** 画面の中身。文字は出さず、画面らしく見える帯だけを並べる */
const createScreen = ({ background, side, lines }: ScreenTheme, seed: number): Part[] => [
  {
    geometry: box(MONITOR.width - 0.024, MONITOR.height - 0.024, 0.002),
    color: background,
    position: [0, MONITOR.y, SCREEN_Z + 0.001],
  },
  {
    geometry: box(0.12, MONITOR.height - 0.024, 0.002),
    color: side,
    position: [-(MONITOR.width - 0.024) / 2 + 0.06, MONITOR.y, SCREEN_Z + 0.003],
  },
  ...LINE_WIDTHS.map((_, index): Part => {
    const width = LINE_WIDTHS[(index + seed) % LINE_WIDTHS.length]
    return {
      geometry: box(width, 0.014, 0.002),
      color: lines[(index + seed) % lines.length],
      position: [-0.15 + width / 2, MONITOR.y + 0.125 - index * 0.048, SCREEN_Z + 0.003],
    }
  }),
]

/** 机の上の部品を、島の中に置く。奥の列は向かい合わせになるよう半回転させる */
const placeOnDesk = (parts: Part[], column: number, side: 1 | -1): Part[] =>
  placeParts(
    parts,
    [(column - (DESK.columns - 1) / 2) * DESK.width, DESK_TOP_Y, (side * DESK.depth) / 2],
    [0, side > 0 ? 0 : Math.PI, 0],
  )

const placeContact = (
  { center: [x, z], ...contact }: Contact,
  column: number,
  side: 1 | -1,
): Contact => ({
  ...contact,
  center: [(column - (DESK.columns - 1) / 2) * DESK.width + side * x, side * (DESK.depth / 2 + z)],
})

const LEG = 0.045
const LEG_HEIGHT = DESK.height - DESK.thickness / 2
/** 天板の端より内側に立てる */
const LEG_Z = DESK.depth - 0.12
const LEGS_X = Array.from(
  { length: DESK.columns + 1 },
  (_, index) => (index / DESK.columns - 0.5) * (ISLAND_WIDTH - 0.3),
)

/** 天板を支える、四角い枠の脚 */
const LEG_PARTS: Part[] = LEGS_X.flatMap((x): Part[] => [
  ...[-1, 1].map(
    (side): Part => ({
      geometry: box(LEG, LEG_HEIGHT, LEG),
      color: COLORS.frame,
      position: [x, LEG_HEIGHT / 2, side * LEG_Z],
    }),
  ),
  ...[LEG / 2, LEG_HEIGHT - LEG / 2].map(
    (y): Part => ({
      geometry: box(LEG, LEG, LEG_Z * 2 - LEG),
      color: COLORS.frame,
      position: [x, y, 0],
    }),
  ),
])

const SEATS = Array.from({ length: DESK.columns }, (_, column) => column).flatMap((column) =>
  ([1, -1] as const).map((side) => ({ column, side })),
)

/** 向かいの席との仕切り。座ったときに、向かいの人の顔は見える高さにする */
const DIVIDER = { height: 0.3, thickness: 0.025 } as const
const DIVIDER_COLORS = ['#7d8a86', '#8a8780', '#6f7a8a']

/** 仕切りの上の小さな植え込み。画面と画面の間に置く */
const TROUGH = { width: 0.56, height: 0.1, depth: 0.13 } as const
const TROUGHS_X = [-DESK.width, 0, DESK.width]
const LEAVES_PER_TROUGH = 24
const TROUGH_TOP = DESK_TOP_Y + DIVIDER.height + TROUGH.height - 0.02

const TROUGH_PARTS = TROUGHS_X.map(
  (x): Part => ({
    geometry: box(TROUGH.width, TROUGH.height, TROUGH.depth),
    color: '#e4e0d7',
    position: [x, TROUGH_TOP - TROUGH.height / 2, 0],
  }),
)

const random = createRandom(21)
export const ISLAND_GREENS = mergeParts(
  TROUGHS_X.flatMap((x) =>
    Array.from({ length: LEAVES_PER_TROUGH }, () => {
      const leaf = {
        position: [
          x + (random() - 0.5) * (TROUGH.width - 0.08),
          TROUGH_TOP - 0.01,
          (random() - 0.5) * (TROUGH.depth - 0.05),
        ] as [number, number, number],
        angle: random() * Math.PI * 2,
        tilt: 0.15 + random() * 0.95,
        size: 0.14 + random() * 0.12,
      }
      return random() > 0.35
        ? createBlade(leaf, random)
        : createBroadLeaf({ ...leaf, size: leaf.size * 0.6 }, random)
    }),
  ),
  { isPlain: true },
)

/** 島の上に吊る、音を吸うフェルトの板。話し声が響く広い部屋の天井に並べる */
const BAFFLE = { count: 9, pitch: 0.24, height: 0.24, thickness: 0.03, y: 3.02 } as const
const BAFFLE_COLORS = [
  ['#8e9a8b', '#a3ad9f'],
  ['#9a948a', '#aea89d'],
  ['#87919c', '#9ca5ae'],
]
const LAMP = { length: 4.6, y: 2.36 } as const

const createCanopy = (island: number): Part[] => [
  ...Array.from({ length: BAFFLE.count }, (_, index): Part => {
    const colors = BAFFLE_COLORS[island % BAFFLE_COLORS.length]
    return {
      geometry: box(ISLAND_WIDTH, BAFFLE.height, BAFFLE.thickness),
      color: colors[index % colors.length],
      position: [0, BAFFLE.y, (index - (BAFFLE.count - 1) / 2) * BAFFLE.pitch],
    }
  }),
  ...[-1, 1].flatMap((side): Part[] => [
    {
      geometry: box(0.03, 0.02, BAFFLE.pitch * (BAFFLE.count - 1)),
      color: COLORS.frame,
      position: [side * 2, BAFFLE.y + BAFFLE.height / 2 + 0.01, 0],
    },
    ...[-1, 1].map(
      (end): Part => ({
        geometry: new CylinderGeometry(0.003, 0.003, TOWER.height - BAFFLE.y - 0.13, 4),
        color: COLORS.frame,
        position: [side * 2, (TOWER.height + BAFFLE.y + 0.13) / 2, end * BAFFLE.pitch * 3],
      }),
    ),
    {
      geometry: new CylinderGeometry(0.003, 0.003, TOWER.height - LAMP.y, 4),
      color: COLORS.frame,
      position: [side * (LAMP.length / 2 - 0.3), (TOWER.height + LAMP.y) / 2, 0.06],
    },
  ]),
  {
    geometry: box(LAMP.length, 0.05, 0.045),
    color: COLORS.frame,
    position: [0, LAMP.y, 0.06],
  },
]

/** 机の上に落ちる光。夜だけ見せる */
export const ISLAND_POOL = createLightPool(
  [ISLAND_WIDTH + 0.4, DESK.depth * 2 + 0.3],
  DESK_TOP_Y + 0.003,
)

const LAMP_LIGHT: Part = {
  geometry: box(LAMP.length - 0.03, 0.012, 0.034),
  color: COLORS.light,
  position: [0, LAMP.y - 0.027, 0.06],
}

/** 天板。1 台ずつ継ぎ目を入れる */
const TOPS = mergeParts(
  Array.from({ length: DESK.columns }, (_, column) => column).flatMap((column) =>
    [-1, 1].map(
      (side): Part => ({
        geometry: box(DESK.width - 0.006, DESK.thickness, DESK.depth - 0.006),
        color: COLORS.maple,
        position: [
          (column - (DESK.columns - 1) / 2) * DESK.width,
          DESK.height,
          (side * DESK.depth) / 2,
        ],
      }),
    ),
  ),
)

/** 島 1 つ分の、天板・脚と机の上の物・画面。それぞれ 1 回で描けるようにまとめる */
export const createIslandItems = (island: number) => {
  const pick = (index: number) => island * 5 + index * 3
  const getItems = (index: number) => [
    ...MONITOR_PARTS,
    ...BELONGINGS[pick(index) % BELONGINGS.length],
  ]
  return {
    tops: TOPS,
    contacts: createContacts(
      [
        { center: [0, 0], size: [ISLAND_WIDTH - 0.04, DIVIDER.thickness] },
        ...SEATS.flatMap(({ column, side }, index) =>
          toContacts(getItems(index)).map((contact) => placeContact(contact, column, side)),
        ),
      ],
      DESK_TOP_Y + 0.002,
    ),
    solids: mergeParts(
      [
        ...LEG_PARTS,
        ...TROUGH_PARTS,
        {
          geometry: box(ISLAND_WIDTH - 0.04, DIVIDER.height, DIVIDER.thickness),
          color: DIVIDER_COLORS[island % DIVIDER_COLORS.length],
          position: [0, DESK_TOP_Y + DIVIDER.height / 2, 0],
        },
        ...SEATS.flatMap(({ column, side }, index) => placeOnDesk(getItems(index), column, side)),
      ],
      { isPlain: true },
    ),
    canopy: mergeParts(createCanopy(island), { isPlain: true }),
    screens: mergeParts(
      [
        LAMP_LIGHT,
        ...SEATS.flatMap(({ column, side }, index) =>
          placeOnDesk(
            createScreen(THEMES[(island + index) % THEMES.length], pick(index)),
            column,
            side,
          ),
        ),
      ],
      { isPlain: true },
    ),
  }
}
