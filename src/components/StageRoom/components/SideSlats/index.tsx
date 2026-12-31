import { createArcBox } from '../../../../arcs'
import { COLORS, TOWER, WALLS } from '../../../../constants'
import { STAGE_SIDE_WALL } from '../../../../fronts'
import { mergeParts } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { at } from '../../../../polar'
import { createSlats, SLAT_CENTER, SLAT_PITCH, SLAT_TOP } from '../../../SlatWall/slats'

const { front, wallThickness } = TOWER
const FACE = front + wallThickness / 2
const RADIUS = FACE + SLAT_CENTER
const FROM = STAGE_SIDE_WALL.from + 0.004
const CURVE_COUNT = Math.floor(((STAGE_SIDE_WALL.to - FROM) * RADIUS) / SLAT_PITCH)

/** 部屋を分ける壁の、壇の側の面。壇の後ろの壁に当たるまで並べる */
const STRAIGHT = { from: FACE + 0.1, to: FACE + 6.4 } as const
const STRAIGHT_COUNT = Math.floor((STRAIGHT.to - STRAIGHT.from) / SLAT_PITCH)
const [OFFSET_X, , OFFSET_Z] = at(wallThickness / 2 + SLAT_CENTER, WALLS.stageEnd - Math.PI / 2)

const SLATS = createSlats(
  [
    ...Array.from({ length: CURVE_COUNT }, (_, index) => {
      const angle = FROM + ((index + 0.5) * SLAT_PITCH) / RADIUS
      const [x, , z] = at(RADIUS, angle)
      return { position: [x, z] as const, yaw: -angle }
    }),
    ...Array.from({ length: STRAIGHT_COUNT }, (_, index) => {
      const [x, , z] = at(STRAIGHT.from + index * SLAT_PITCH, WALLS.stageEnd)
      return {
        position: [x + OFFSET_X, z + OFFSET_Z] as const,
        yaw: Math.PI / 2 - WALLS.stageEnd,
      }
    }),
  ],
  'charcoal',
)

/** 格子の上に仕込んだ照明 */
const LIGHT = mergeParts(
  [
    {
      geometry: createArcBox({
        inner: FACE + 0.015,
        outer: FACE + 0.035,
        from: FROM,
        to: STAGE_SIDE_WALL.to - 0.006,
        bottom: SLAT_TOP + 0.005,
        top: SLAT_TOP + 0.019,
      }),
      color: COLORS.warmLight,
    },
  ],
  { isPlain: true },
)

/** 壇の右側の壁。後ろの壁と同じ黒い縦格子を、曲がった壁に沿って続ける */
export const SideSlats = () => (
  <>
    <mesh geometry={SLATS} material={MATERIALS.wood} />
    <mesh geometry={LIGHT} material={MATERIALS.light} />
  </>
)
