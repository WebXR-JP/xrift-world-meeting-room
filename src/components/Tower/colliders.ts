import { OPENINGS, TOWER } from '../../constants'
import { FRONTS, STAGE_SIDE_WALL } from '../../fronts'
import type { ColliderArc } from '../ArcColliders'
import { SILL } from './glass'
import {
  CORE_COLUMN_ANGLES,
  CORE_COLUMNS,
  CORE_SECTORS,
  WINDOW_COLUMN_ANGLES,
  WINDOW_COLUMNS,
} from './walls'

const { core, front, shelfFront, glazing, height, wallThickness } = TOWER
const FULL_HEIGHT = { bottom: 0, top: height } as const
const FRONT_DEPTH = { inner: front - wallThickness / 2, outer: front + wallThickness / 2 } as const

/** 弧に沿った壁の当たり判定 */
export const WALL_ARCS: readonly ColliderArc[] = [
  // 棚と、その裏の壁
  ...CORE_SECTORS.map((sector) => ({
    ...FULL_HEIGHT,
    ...sector,
    inner: shelfFront,
    outer: core + 0.04,
  })),
  ...OPENINGS.angles.map((angle) => ({
    inner: shelfFront,
    outer: core,
    from: angle - OPENINGS.halfArc,
    to: angle + OPENINGS.halfArc,
    bottom: OPENINGS.height,
    top: height,
  })),
  ...FRONTS.flatMap(({ pier, glass }) => [
    { ...FULL_HEIGHT, ...FRONT_DEPTH, ...pier },
    { ...FULL_HEIGHT, ...FRONT_DEPTH, ...glass },
  ]),
  { ...FULL_HEIGHT, ...FRONT_DEPTH, ...STAGE_SIDE_WALL },
  // 窓ぎわの箱の上には乗れないよう、箱の手前から壁にする
  { ...FULL_HEIGHT, inner: SILL.inner, outer: glazing + 0.3, from: -Math.PI, to: Math.PI },
]

/** 柱の当たり判定 */
export const COLUMNS = [
  ...CORE_COLUMN_ANGLES.map((angle) => ({ angle, ...CORE_COLUMNS })),
  ...WINDOW_COLUMN_ANGLES.map((angle) => ({ angle, ...WINDOW_COLUMNS })),
]
