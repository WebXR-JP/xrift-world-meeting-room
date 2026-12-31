import { ROOM_MIDDLE } from '../../constants'
import { degrees } from '../../polar'

/** 机の島。左右に 4 台、向かい合わせに 2 列並べる */
export const DESK = {
  width: 1.4,
  depth: 0.7,
  height: 0.72,
  thickness: 0.03,
  columns: 4,
} as const

export const ISLAND_WIDTH = DESK.width * DESK.columns

/** 天板の上の面の高さ */
export const DESK_TOP_Y = DESK.height + DESK.thickness / 2

/** 島は、窓へ向かって放射状に並べる */
export const ISLANDS = [-77.5, -97.5, -117.5].map(degrees)
export const ISLAND_DISTANCE = ROOM_MIDDLE + 0.3
