import { CylinderGeometry } from 'three'
import { createArcBox, createCurvedPanel } from '../../arcs'
import { ACCENTS, COLORS, OPENINGS, ROOM_MIDDLE, TOWER, WALLS } from '../../constants'
import { FRONTS, STAGE_SIDE_WALL } from '../../fronts'
import { createBoxGeometry, getTopLight, mergeParts, type Part } from '../../geometry'
import { at, degrees, turnTo } from '../../polar'
import type { Sector } from '../../rooms'
import { SURFACES } from '../../surfaces'
import { PORTALS } from './floors'

const { core, front, glazing, height, wallThickness } = TOWER
export const PLINTH = 0.08
/** 腰の高さまでの合板 */
export const WAINSCOT = { top: 1, thickness: 0.035 } as const
const TRIM = 0.014

/** 受付を囲む壁のうち、出口と出口の間 */
export const CORE_SECTORS: readonly Sector[] = OPENINGS.angles.map((angle, index) => {
  const next = OPENINGS.angles[index + 1] ?? OPENINGS.angles[0] + Math.PI * 2
  return { from: angle + OPENINGS.halfArc, to: next - OPENINGS.halfArc }
})

const CORE_WALLS: Part[] = [
  ...CORE_SECTORS.map((sector) => ({ ...sector, bottom: WAINSCOT.top })),
  ...OPENINGS.angles.map((angle) => ({
    from: angle - OPENINGS.halfArc,
    to: angle + OPENINGS.halfArc,
    bottom: OPENINGS.height,
  })),
].map(
  (panel): Part => ({
    geometry: createCurvedPanel({
      ...panel,
      radius: core,
      top: height,
      tileSize: SURFACES.plaster.tileSize,
      isFacingOut: true,
    }),
    color: '#4a4d51',
  }),
)

/** 部屋を分ける壁の、面ごとの仕上げ。side は時計回りの側が 1 */
const WALL_FACES = [
  { angle: WALLS.officeStart, side: -1, color: COLORS.wall },
  { angle: WALLS.officeStart, side: 1, color: COLORS.plywood, isWood: true },
  { angle: WALLS.meetingStart, side: -1, color: COLORS.plywood, isWood: true },
  { angle: WALLS.meetingStart, side: 1, color: ACCENTS.sage },
  { angle: WALLS.middle, side: -1, color: '#56595d' },
  { angle: WALLS.middle, side: 1, color: '#56595d' },
  { angle: WALLS.stageStart, side: -1, color: '#d6c5b6' },
  { angle: WALLS.stageStart, side: 1, color: '#4a4d51' },
  { angle: WALLS.stageEnd, side: -1, color: '#303236' },
  { angle: WALLS.stageEnd, side: 1, color: COLORS.plywood, isWood: true },
  { angle: WALLS.officeEnd, side: -1, color: COLORS.plywood, isWood: true },
  { angle: WALLS.officeEnd, side: 1, color: COLORS.wall },
] as const

const WALL_LENGTH = glazing - front - 0.02

const createWallFace = (
  { angle, side, color }: (typeof WALL_FACES)[number],
  tileSize: number,
): Part => {
  const geometry = createBoxGeometry([wallThickness / 2, height, WALL_LENGTH], tileSize)
  geometry.translate((side * wallThickness) / 4, height / 2, 0)
  return {
    geometry,
    color,
    position: at(ROOM_MIDDLE, angle),
    rotation: turnTo(angle),
  }
}

export const PLASTER_WALLS = mergeParts(
  [
    ...CORE_WALLS,
    ...WALL_FACES.filter((face) => !('isWood' in face)).map((face) =>
      createWallFace(face, SURFACES.plaster.tileSize),
    ),
    {
      geometry: createArcBox({
        inner: front - wallThickness / 2,
        outer: front + wallThickness / 2,
        ...STAGE_SIDE_WALL,
        bottom: 0,
        top: height,
        tileSize: SURFACES.plaster.tileSize,
      }),
      color: '#4a4d51',
    },
  ],
  { shade: 'own' },
)

export const WOOD_WALLS = mergeParts(
  [
    ...CORE_SECTORS.map(
      (sector): Part => ({
        geometry: createArcBox({
          inner: core - 0.02,
          outer: core + WAINSCOT.thickness,
          ...sector,
          bottom: PLINTH,
          top: WAINSCOT.top,
          tileSize: SURFACES.plywood.tileSize,
        }),
        color: COLORS.plywood,
      }),
    ),
    ...WALL_FACES.filter((face) => 'isWood' in face).map((face) =>
      createWallFace(face, SURFACES.plywood.tileSize),
    ),
  ],
  { shade: 'own' },
)

/** 幅木と出口の枠と、ドアの横の細い壁 */
export const DARK_TRIM = mergeParts(
  [
    ...PORTALS,
    ...CORE_SECTORS.map(
      (sector): Part => ({
        geometry: createArcBox({
          inner: core - 0.02,
          outer: core + WAINSCOT.thickness - 0.012,
          ...sector,
          bottom: 0,
          top: PLINTH,
        }),
        color: COLORS.frame,
      }),
    ),
    ...FRONTS.map(
      ({ pier }): Part => ({
        geometry: createArcBox({
          inner: front - wallThickness / 2 - 0.01,
          outer: front + wallThickness / 2,
          ...pier,
          bottom: 0,
          top: height,
        }),
        color: COLORS.charcoal,
      }),
    ),
  ],
  { isPlain: true },
)

/** 廊下の、受付を囲む壁の前に並ぶ柱 */
export const CORE_COLUMNS = { radius: 0.15, distance: core + 0.24 } as const
export const CORE_COLUMN_ANGLES = [-24, 24, 60, 98, 136, -60, -98, -136].map(degrees)
/** 窓ぎわの太い柱 */
export const WINDOW_COLUMNS = { radius: 0.3, distance: glazing - 0.9 } as const
export const WINDOW_COLUMN_ANGLES = [-5, 25, 60, 95, 157.5, -157.5, -87.5, -107.5].map(degrees)

/** 漆喰で仕上げた柱。上と下に細い溝を回して、床と天井から浮いて見せる */
const createColumn = (distance: number, radius: number, angle: number): Part[] => [
  {
    geometry: new CylinderGeometry(radius, radius, height - 0.13, 32, 8, true),
    color: COLORS.column,
    position: at(distance, angle, height / 2 + 0.015),
  },
  ...[0.045, height - 0.025].map(
    (y): Part => ({
      geometry: new CylinderGeometry(radius - 0.02, radius - 0.02, y < 1 ? 0.1 : 0.06, 24, 1, true),
      color: COLORS.frame,
      position: at(distance, angle, y),
    }),
  ),
]

export const COLUMN_PARTS = mergeParts(
  [
    ...CORE_COLUMN_ANGLES.flatMap((angle) =>
      createColumn(CORE_COLUMNS.distance, CORE_COLUMNS.radius, angle),
    ),
    ...WINDOW_COLUMN_ANGLES.flatMap((angle) =>
      createColumn(WINDOW_COLUMNS.distance, WINDOW_COLUMNS.radius, angle),
    ),
  ],
  { isPlain: true, floorY: 0, getLight: getTopLight },
)

export const METAL = mergeParts(
  [
    ...CORE_SECTORS.map(
      (sector): Part => ({
        geometry: createArcBox({
          inner: core - 0.02,
          outer: core + WAINSCOT.thickness + 0.012,
          ...sector,
          bottom: WAINSCOT.top,
          top: WAINSCOT.top + TRIM,
        }),
        color: COLORS.chrome,
      }),
    ),
  ],
  { isPlain: true },
)
