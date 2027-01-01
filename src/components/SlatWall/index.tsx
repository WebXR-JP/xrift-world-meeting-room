import { BoxGeometry } from 'three'
import { COLORS } from '../../constants'
import { mergeParts } from '../../geometry'
import { MATERIALS } from '../../materials'
import { createSlats, SLAT_CENTER, SLAT_PITCH, SLAT_TOP, SLAT_WALL_WIDTH } from './slats'

const COUNT = Math.floor(SLAT_WALL_WIDTH / SLAT_PITCH)

const SLATS = createSlats(
  Array.from({ length: COUNT }, (_, index) => ({
    position: [(index - (COUNT - 1) / 2) * SLAT_PITCH, SLAT_CENTER] as const,
    yaw: 0,
  })),
  'oak',
  [
    {
      geometry: new BoxGeometry(SLAT_WALL_WIDTH + 0.04, SLAT_TOP, 0.01),
      color: '#2a2420',
      position: [0, SLAT_TOP / 2, 0.005],
    },
  ],
)

/** 格子の上に仕込んだ照明 */
const LIGHT = mergeParts(
  [
    {
      geometry: new BoxGeometry(SLAT_WALL_WIDTH, 0.014, 0.02),
      color: COLORS.warmLight,
      position: [0, SLAT_TOP + 0.012, 0.03],
    },
  ],
  { isPlain: true },
)

/** 会議室の画面の後ろの、木の縦格子。原点は、壁に付く面の床の真ん中 */
export const SlatWall = () => (
  <>
    <mesh geometry={SLATS} material={MATERIALS.wood} />
    <mesh geometry={LIGHT} material={MATERIALS.light} />
  </>
)
