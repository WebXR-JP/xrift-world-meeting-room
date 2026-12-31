import { BoxGeometry, PlaneGeometry } from 'three'
import { createArcBox } from '../../arcs'
import { COLORS, OPENINGS, TOWER } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { at, degrees, turnTo } from '../../polar'
import { createRandom, type Random } from '../../random'
import type { Sector } from '../../rooms'
import { NARROW_ITEMS, WIDE_ITEMS } from './items'

const { shelfFront, shelfBack, height } = TOWER
const DEPTH = shelfBack - shelfFront
const BOARD = 0.022
/** 棚板の高さ。どの列でもそろえて、まわりをぐるりと一周する線にする */
const LEVELS = [0.1, 0.5, 0.91, 1.33, 1.76, 2.19, OPENINGS.height + 0.02, 3.02, 3.41, height]
/** この段より上は、出口の上も棚が続く */
const TOP_ROW = 7
/** 出口の上の、案内を貼る板の段 */
export const LINTEL = { bottom: LEVELS[TOP_ROW - 1], top: LEVELS[TOP_ROW] } as const

/** ロゴを付ける所。棚を抜いて、黒い板をはめる */
export const LOGO_PANEL = { halfArc: degrees(15.5), bottom: LEVELS[2], top: LEVELS[6] } as const
const LOGO_ROWS = { first: 2, last: 5 }

/** マス目の幅の目盛り。大小を混ぜても、縦の板の位置がそろって見える */
const UNIT = degrees(2.7)
const SPANS = [1, 1, 2, 2, 3]

/** 段ごとの、棚のある範囲 */
const getSectors = (row: number): Sector[] => {
  if (row >= TOP_ROW) return [{ from: -Math.PI, to: Math.PI }]
  const [left, right, back] = OPENINGS.angles
  const { halfArc } = OPENINGS
  const front: Sector = { from: left + halfArc, to: right - halfArc }
  const hasLogo = row >= LOGO_ROWS.first && row <= LOGO_ROWS.last
  return [
    ...(hasLogo
      ? [
          { from: front.from, to: -LOGO_PANEL.halfArc },
          { from: LOGO_PANEL.halfArc, to: front.to },
        ]
      : [front]),
    { from: right + halfArc, to: back - halfArc },
    { from: -back + halfArc, to: left - halfArc },
  ]
}

/** 範囲を、大小のマス目に分ける */
const splitSector = ({ from, to }: Sector, random: Random): Sector[] => {
  const cells: Sector[] = []
  let start = from
  while (start < to - 1e-6) {
    const span = SPANS[Math.floor(random() * SPANS.length)] * UNIT
    // 半端な細い残りが出るなら、最後のマス目に含める
    const end = to - (start + span) < UNIT * 0.9 ? to : start + span
    cells.push({ from: start, to: end })
    start = end
  }
  return cells
}

interface Cell extends Sector {
  bottom: number
  top: number
}

const random = createRandom(21)

const CELLS: readonly Cell[] = LEVELS.slice(1).flatMap((top, row) =>
  getSectors(row)
    .flatMap((sector) => splitSector(sector, random))
    .map((sector) => ({ ...sector, bottom: LEVELS[row], top })),
)

const getMiddle = ({ from, to }: Sector) => (from + to) / 2

const createUpright = (angle: number, bottom: number, top: number): Part => ({
  geometry: new BoxGeometry(BOARD, top - bottom, DEPTH - 0.004),
  color: COLORS.maple,
  position: at((shelfFront + shelfBack) / 2, angle, (bottom + top) / 2),
  rotation: turnTo(angle),
})

const createBoard = (sector: Sector, y: number): Part => ({
  geometry: createArcBox({
    inner: shelfFront,
    outer: shelfBack,
    ...sector,
    bottom: y - BOARD / 2,
    top: y + BOARD / 2,
    tileSize: 1.2,
  }),
  color: COLORS.maple,
})

/** 縦の板。となり合うマス目で 1 枚を分け合う */
const UPRIGHTS = [
  ...new Map(
    CELLS.flatMap(({ from, to, bottom, top }) =>
      // 真後ろは -π と π が同じ所になる
      [from, to].map((angle): [string, Part] => [
        `${Math.round(Math.cos(angle) * 1e4)},${Math.round(Math.sin(angle) * 1e4)},${bottom}`,
        createUpright(angle, bottom, top),
      ]),
    ),
  ).values(),
]

/** 棚板。ロゴの板の下にも通す */
const BOARDS = LEVELS.flatMap((y, level) => {
  const isUnderLogo = level === LOGO_ROWS.first
  const row = isUnderLogo ? level - 1 : Math.min(level, TOP_ROW)
  return getSectors(row).map((sector) => createBoard(sector, Math.min(y, height - BOARD / 2)))
})

/** 出口の上の、案内を貼る板 */
const LINTELS = OPENINGS.angles.map(
  (angle): Part => ({
    geometry: createArcBox({
      inner: shelfFront,
      outer: shelfFront + 0.03,
      from: angle - OPENINGS.halfArc,
      to: angle + OPENINGS.halfArc,
      ...LINTEL,
      tileSize: 1.2,
    }),
    color: COLORS.maple,
  }),
)

export const SHELF = mergeParts([...BOARDS, ...LINTELS, ...UPRIGHTS])

/** 棚の下の、奥まった台座 */
export const SHELF_BASE = mergeParts(
  getSectors(0).map((sector) => ({
    geometry: createArcBox({
      inner: shelfFront + 0.05,
      outer: shelfBack,
      ...sector,
      bottom: 0,
      top: LEVELS[0],
    }),
    color: COLORS.frame,
  })),
  { isPlain: true },
)

/** マス目の奥の、照明を受けて光る面 */
export const SHELF_BACK = mergeParts(
  CELLS.map((cell) => ({
    geometry: new PlaneGeometry(
      2 * shelfBack * Math.tan((cell.to - cell.from) / 2),
      cell.top - cell.bottom,
    ),
    color: random() < 0.14 ? '#7d5f45' : '#f3c793',
    position: at(shelfBack - 0.012, getMiddle(cell), (cell.bottom + cell.top) / 2),
    rotation: turnTo(getMiddle(cell)),
  })),
)

const FILL = 0.6

const fillCell = (cell: Cell, index: number): Part[] => {
  if (random() > FILL) return []
  const space = {
    width: shelfFront * (cell.to - cell.from) - BOARD,
    height: cell.top - cell.bottom - BOARD,
    depth: DEPTH,
  }
  const items = space.width > 0.45 ? WIDE_ITEMS : NARROW_ITEMS
  // 決めた順に使っていき、同じ物が続けて並ばないようにする
  const createItem = items[(index * 7 + Math.floor(random() * 2)) % items.length]
  const angle = getMiddle(cell) + (random() - 0.5) * (space.width > 0.45 ? 0.03 : 0.01)
  const [x, , z] = at(shelfFront + DEPTH * 0.48, angle)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return createItem(space, random).map(
    ({ geometry, color, position: [px, py, pz] = [0, 0, 0], rotation = [0, 0, 0] }): Part => ({
      geometry: geometry
        .clone()
        .rotateX(rotation[0])
        .rotateY(rotation[1] - angle),
      color,
      // 物の置き場所も、棚の向きに合わせて回す
      position: [x + px * cos - pz * sin, cell.bottom + BOARD / 2 + py, z + px * sin + pz * cos],
    }),
  )
}

/** 棚を向きで 4 つに分けた、何番目か */
const getQuarter = (cell: Cell) =>
  Math.min(3, Math.floor((getMiddle(cell) + Math.PI) / (Math.PI / 2)))

/** 棚に置く物。乱数で決めているので、埋める順番を変えると、置いてある物も変わる */
export const SHELF_ITEMS = mergeParts(
  [0, 1, 2, 3].flatMap((quarter) =>
    CELLS.filter((cell) => getQuarter(cell) === quarter).flatMap(fillCell),
  ),
  { isPlain: true },
)
