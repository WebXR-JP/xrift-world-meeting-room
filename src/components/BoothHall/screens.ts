import { PlaneGeometry } from 'three'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { SURFACES } from '../../surfaces'
import { BENCH, SCREEN } from './constants'
import { createBoard, DIVIDERS, type Divider, LENGTH, placeAt } from './dividers'

/** 通路の側の柱の、仕切りの板の真ん中からの幅 */
const PILLAR = BENCH.back + 0.01
/** 通路の側のガラスは、座面の前から机のふちまで。机の前は出入りできるように空ける */
const WING = BENCH.front + 0.06
/** 背もたれの上の、横から見える所 */
const ABOVE_BACK = BENCH.backHeight + 0.03
const GLASS_COLOR = '#c9d6ce'

const getGlass = (width: number, skirt: number): Part => {
  const height = SCREEN.top - SCREEN.frame - skirt
  return {
    geometry: new PlaneGeometry(width, height),
    color: GLASS_COLOR,
    position: [0, skirt + height / 2, 0],
    uvScale: [width / SURFACES.reeded.tileSize, 1],
  }
}

const post = (x: number, z: number, shift: number): Part => ({
  geometry: createBoard(SCREEN.frame, SCREEN.top, SCREEN.depth),
  color: COLORS.walnut,
  position: [x, SCREEN.top / 2, z],
  uvShift: [shift * 0.31, shift * 0.17],
})

const createWood = ({ side }: Divider, shift: number): Part[] => {
  const end = LENGTH / 2
  const width = WING - PILLAR
  const middle = (side * (WING + PILLAR)) / 2
  return [
    // 通路の側のガラスの、下の板と上の枠
    {
      geometry: createBoard(width, SCREEN.skirt - SCREEN.gap, SCREEN.depth),
      color: COLORS.walnut,
      position: [middle, (SCREEN.skirt + SCREEN.gap) / 2, end],
      uvShift: [shift * 0.31, shift * 0.17],
    },
    {
      geometry: createBoard(width, SCREEN.frame, SCREEN.depth),
      color: COLORS.walnut,
      position: [middle, SCREEN.top - SCREEN.frame / 2, end],
    },
    post(side * (WING + SCREEN.frame / 2), end, shift),
    // 背もたれの上のガラスの、上の枠と窓の側の柱
    {
      geometry: createBoard(SCREEN.depth, SCREEN.frame, LENGTH),
      color: COLORS.walnut,
      position: [0, SCREEN.top - SCREEN.frame / 2, 0],
    },
    post(0, -end, shift),
  ]
}

export const SCREEN_WOOD = DIVIDERS.flatMap((divider, index) =>
  placeAt(createWood(divider, index), divider.angle),
)

export const SCREEN_GLASS = mergeParts(
  DIVIDERS.flatMap(({ angle, side }) => {
    const front = getGlass(WING - PILLAR, SCREEN.skirt)
    const above = getGlass(LENGTH, ABOVE_BACK)
    return placeAt(
      [
        {
          ...front,
          position: [(side * (WING + PILLAR)) / 2, front.position?.[1] ?? 0, LENGTH / 2],
        },
        { ...above, rotation: [0, Math.PI / 2, 0] },
      ],
      angle,
    )
  }),
)
