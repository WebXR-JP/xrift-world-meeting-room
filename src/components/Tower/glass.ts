import { BoxGeometry } from 'three'
import { createArcBox, createCurvedPanel } from '../../arcs'
import { COLORS, DOOR, TOWER, WALLS } from '../../constants'
import { FRONTS, GLASS_LAYERS } from '../../fronts'
import { mergeParts, type Part } from '../../geometry'
import { at, degrees, turnTo } from '../../polar'
import type { Sector } from '../../rooms'
import { FILM, FILM_HALF_HEIGHT } from '../../shading/film'
import { GLARE } from '../../surfaces'

const { front, glazing, height } = TOWER
const RAIL = { bottom: 0.09, top: 0.06, depth: 0.07 } as const
/** ドアの上の横木 */
const HEAD = 0.05

interface Pane extends Sector {
  bottom: number
  top: number
}

const PANES: readonly Pane[] = FRONTS.flatMap(({ glass, door }) => [
  { ...glass, bottom: RAIL.bottom, top: height - RAIL.top },
  { ...door, bottom: DOOR.height + HEAD, top: height - RAIL.top },
])

const createPane = (pane: Pane, radius: number, tileSize: number): Part => ({
  geometry: createCurvedPanel({ ...pane, radius, tileSize }),
  color: '#ffffff',
})

/** 部屋の前のガラス。透明なだけだと、あることが分からないので、光の筋を映り込ませる */
export const FRONT_GLASS = mergeParts(PANES.map((pane) => createPane(pane, front, GLARE.tileSize)))

/** ガラスに貼った白い線の帯。座っている人の手元を隠し、立っている人の顔は隠さない */
export const FILM_BAND = mergeParts(
  FRONTS.map(({ glass }) =>
    createPane(
      { ...glass, bottom: FILM.center - FILM_HALF_HEIGHT, top: FILM.center + FILM_HALF_HEIGHT },
      front - GLASS_LAYERS.film,
      1,
    ),
  ),
  { isPlain: true },
)

/** 窓ガラス */
export const WINDOW_GLASS = mergeParts([
  createPane(
    { from: -Math.PI, to: Math.PI, bottom: 0, top: height },
    glazing - 0.02,
    GLARE.tileSize * 2,
  ),
])

const rail = (sector: Sector, bottom: number, top: number): Part => ({
  geometry: createArcBox({
    inner: front - RAIL.depth / 2,
    outer: front + RAIL.depth / 2,
    ...sector,
    bottom,
    top,
  }),
  color: COLORS.steel,
})

/** ガラスの継ぎ目の間隔 */
const JOINT_STEP = degrees(6.5)
const getJoints = ({ from, to }: Sector) => {
  const count = Math.max(1, Math.round((to - from) / JOINT_STEP))
  return Array.from({ length: count - 1 }, (_, index) => from + ((index + 1) * (to - from)) / count)
}

const post = (angle: number, width: number, depth: number): Part => ({
  geometry: new BoxGeometry(width, height, depth),
  color: COLORS.steel,
  position: at(front, angle, height / 2),
  rotation: turnTo(angle),
})

export const FRONT_FRAMES = mergeParts(
  FRONTS.flatMap(({ glass, door }): Part[] => [
    rail(glass, 0, RAIL.bottom),
    rail(
      { from: Math.min(glass.from, door.from), to: Math.max(glass.to, door.to) },
      height - RAIL.top,
      height,
    ),
    rail(door, DOOR.height, DOOR.height + HEAD),
    // 敷居。廊下から、ドアの下に部屋のじゅうたんが見えないようにする
    rail(door, 0, 0.012),
    post(door.from, 0.045, RAIL.depth + 0.01),
    post(door.to, 0.045, RAIL.depth + 0.01),
    ...getJoints(glass).map((angle) => post(angle, 0.012, 0.024)),
  ]).concat(Object.values(WALLS).map((angle) => post(angle, 0.014, TOWER.wallThickness + 0.04))),
  { isPlain: true },
)

const MULLION_STEP = degrees(5)
/** 窓ぎわの空調の箱。外がよく見えるよう低くする */
export const SILL = { inner: glazing - 0.4, height: 0.36 } as const

export const WINDOW_FRAMES = mergeParts(
  [
    ...Array.from({ length: 72 }, (_, index): Part => {
      const angle = index * MULLION_STEP
      return {
        geometry: new BoxGeometry(index % 3 ? 0.045 : 0.09, height, index % 3 ? 0.1 : 0.2),
        color: '#4a4e53',
        position: at(glazing - (index % 3 ? 0.07 : 0.12), angle, height / 2),
        rotation: turnTo(angle),
      }
    }),
    {
      geometry: createArcBox({
        inner: glazing - 0.24,
        outer: glazing,
        from: -Math.PI,
        to: Math.PI,
        bottom: height - 0.14,
        top: height + 0.01,
      }),
      color: '#4a4e53',
    },
    {
      geometry: createArcBox({
        inner: SILL.inner,
        outer: glazing,
        from: -Math.PI,
        to: Math.PI,
        bottom: 0.05,
        top: SILL.height,
      }),
      color: '#d3d4d1',
    },
    {
      geometry: createArcBox({
        inner: SILL.inner + 0.03,
        outer: glazing,
        from: -Math.PI,
        to: Math.PI,
        bottom: 0,
        top: 0.05,
      }),
      color: COLORS.frame,
    },
    // 風の吹き出し口
    {
      geometry: createArcBox({
        inner: SILL.inner + 0.09,
        outer: SILL.inner + 0.19,
        from: -Math.PI,
        to: Math.PI,
        bottom: SILL.height - 0.01,
        top: SILL.height + 0.002,
      }),
      color: '#3a3d41',
    },
  ],
  { isPlain: true },
)
