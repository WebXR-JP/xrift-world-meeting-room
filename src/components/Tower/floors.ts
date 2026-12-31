import { createArcBox, createFlatArc, createRoundedArc } from '../../arcs'
import { BOOTH_HALL, BOOTHS } from '../../booths'
import { COLORS, CORRIDOR_MIDDLE, OPENINGS, ROOM_MIDDLE, TOWER, WALLS } from '../../constants'
import { RUG_AREAS } from '../../footsteps/floor'
import { createBoxGeometry, mergeParts, type Part } from '../../geometry'
import { at, degrees } from '../../polar'
import { MEETING_ROOMS, OFFICE_ROOM, type Room, type Sector, STAGE_ROOM } from '../../rooms'
import { SURFACES } from '../../surfaces'

const { core, front, glazing, height } = TOWER
const FULL = { from: -Math.PI, to: Math.PI } as const
/** 廊下から窓まで、仕切りの無い所。ラウンジと、ボックス席の区画 */
const OPEN_AREAS: readonly Sector[] = [
  { from: WALLS.stageEnd, to: Math.PI * 2 + WALLS.officeEnd },
  BOOTH_HALL,
]

const tileFloor = (sector: { inner: number; outer: number; from: number; to: number }): Part => ({
  geometry: createFlatArc({ ...sector, y: 0, tileSize: SURFACES.tile.tileSize }),
  color: COLORS.tile,
})

/** 受付・廊下・ラウンジと、ボックス席の間の通路の床。ここでは声が距離で変わる */
export const TILE_FLOOR = mergeParts(
  [
    tileFloor({ inner: 0, outer: front, ...FULL }),
    ...OPEN_AREAS.map((sector) => tileFloor({ inner: front, outer: glazing, ...sector })),
  ],
  { shade: 'own' },
)

const carpetFloor = ({ from, to, color }: Room): Part => ({
  geometry: createFlatArc({
    inner: front,
    outer: glazing,
    from,
    to,
    y: 0,
    tileSize: SURFACES.carpet.tileSize,
  }),
  color,
})

/** 部屋の床。色と素材が変わるところが、声の境目 */
export const CARPET_FLOOR = mergeParts(
  [...MEETING_ROOMS, STAGE_ROOM, OFFICE_ROOM].map(carpetFloor),
  { shade: 'own' },
)

/** 床の継ぎ目から空が見えないよう、下に敷く */
export const UNDERLAY = createFlatArc({ inner: 0, outer: glazing + 0.2, y: -0.02, ...FULL })

const RUG_SHAPE = { bottom: -0.02, top: 0.012, bevel: 0.01 } as const
/** ソファの下のじゅうたんと、ボックス席の敷物。ボックス席は、敷物の上がその席の声の範囲 */
export const RUG = mergeParts(
  [
    ...RUG_AREAS.map(
      (area): Part => ({
        geometry: createRoundedArc({ ...area, ...RUG_SHAPE }),
        color: '#827c72',
      }),
    ),
    ...BOOTHS.map(
      ({ inner, from, to }): Part => ({
        geometry: createRoundedArc({ inner, outer: glazing - 0.38, from, to, ...RUG_SHAPE }),
        color: '#6f7069',
      }),
    ),
  ],
  { shade: 'floor' },
)

/** 天井の板の割り付け。窓の桟とそろえて、真ん中から放射状に並べる */
const CEILING_TILE = { angle: degrees(5), depth: 1.3 } as const

const ceiling = (sector: { inner: number; from: number; to: number }, color: string): Part => ({
  geometry: createFlatArc({
    ...sector,
    outer: glazing,
    y: height,
    radialTile: CEILING_TILE,
    isFacingDown: true,
  }),
  color,
})

/** 天井。発表ステージだけ、照明が目立つように暗くする */
export const CEILING = mergeParts(
  [
    {
      geometry: createFlatArc({
        inner: core - 0.02,
        outer: front,
        ...FULL,
        y: height,
        radialTile: CEILING_TILE,
        isFacingDown: true,
      }),
      color: COLORS.ceiling,
    },
    ceiling({ inner: front, from: STAGE_ROOM.from, to: STAGE_ROOM.to }, '#55585d'),
    ...OPEN_AREAS.map((sector) => ceiling({ inner: front, ...sector }, '#7d7265')),
    ...[...MEETING_ROOMS, OFFICE_ROOM].map(({ from, to }) =>
      ceiling({ inner: front, from, to }, COLORS.ceiling),
    ),
  ],
  { shade: 'own' },
)

const LOUVER = { inner: front + 0.35, outer: glazing - 0.35, depth: 0.15, width: 0.038 } as const
const LOUVER_STEP = degrees(1.125)
const LOUVER_ANGLES = OPEN_AREAS.flatMap(({ from, to }) => {
  const count = Math.round((to - from) / LOUVER_STEP)
  return Array.from({ length: count - 1 }, (_, index) => from + ((index + 1) * (to - from)) / count)
})

/** 仕切りの無い所の天井の、窓へ向かって伸びる木の格子 */
export const LOUVERS = mergeParts(
  LOUVER_ANGLES.map(
    (angle, index): Part => ({
      geometry: createBoxGeometry(
        [LOUVER.outer - LOUVER.inner, LOUVER.depth, LOUVER.width],
        SURFACES.grain.tileSize,
      ),
      color: index % 3 ? '#c4a47c' : '#b89970',
      position: at((LOUVER.inner + LOUVER.outer) / 2, angle, height - LOUVER.depth / 2 - 0.01),
      // 木目が長さの向きに通るよう、横長の形で作って回す
      rotation: [0, Math.PI / 2 - angle, 0],
      uvShift: [(index * 0.37) % 1, (index * 0.61) % 1],
    }),
  ),
)

const LINE = { width: 0.05, depth: 0.012 } as const
const LINE_STEP = degrees(10)

/** 部屋ごとの、窓へ向かって伸びる細い照明。床の明るい所（shading/lightMaps）と同じ目盛りに置く */
const getLines = (from: number, to: number) => {
  const first = Math.floor(from / LINE_STEP + 1e-6) + 1
  const last = Math.ceil(to / LINE_STEP - 1e-6) - 1
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * LINE_STEP)
}

const createLine = (angle: number): Part => {
  const half = LINE.width / ROOM_MIDDLE / 2
  return {
    geometry: createArcBox({
      inner: front + 0.9,
      outer: glazing - 0.9,
      from: angle - half,
      to: angle + half,
      bottom: height - LINE.depth,
      top: height + 0.01,
    }),
    color: COLORS.light,
  }
}

/** 天井の照明。廊下は一周つながった輪、部屋は放射状の線 */
export const CEILING_LIGHTS = mergeParts(
  [
    {
      geometry: createArcBox({
        inner: CORRIDOR_MIDDLE - LINE.width / 2,
        outer: CORRIDOR_MIDDLE + LINE.width / 2,
        ...FULL,
        bottom: height - LINE.depth,
        top: height + 0.01,
      }),
      color: COLORS.light,
    },
    ...[...MEETING_ROOMS, OFFICE_ROOM].flatMap(({ from, to }) =>
      getLines(from, to).map(createLine),
    ),
    // 発表ステージの客席の上は、StageLights が客席の向きに合わせて付ける
    createLine(degrees(52)),
  ],
  { isPlain: true },
)

/** 受付の出口の内側に付ける、黒い枠 */
export const PORTALS: Part[] = OPENINGS.angles.flatMap((angle): Part[] => {
  const { halfArc, height: top } = OPENINGS
  const frame = { inner: TOWER.shelfFront - 0.03, outer: core + 0.03 }
  const thickness = degrees(0.6)
  return [
    ...[-1, 1].map((side): Part => {
      // 壁や棚の端と同じ面に重なるとちらつくので、出口の側へ少し出す
      const edge = angle + side * (halfArc - degrees(0.3))
      return {
        geometry: createArcBox({
          ...frame,
          from: Math.min(edge, edge + side * thickness),
          to: Math.max(edge, edge + side * thickness),
          bottom: 0,
          top: top + 0.04,
        }),
        color: COLORS.charcoal,
      }
    }),
    {
      geometry: createArcBox({
        ...frame,
        from: angle - halfArc,
        to: angle + halfArc,
        bottom: top,
        top: top + 0.04,
      }),
      color: COLORS.charcoal,
    },
  ]
})
