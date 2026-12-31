import { createRoundedArc } from '../../arcs'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import type { Sector } from '../../rooms'
import { SURFACES } from '../../surfaces'

/** 建物の中心を向く、弧の形のソファ */
export const SOFA = {
  depth: 0.95,
  back: 0.24,
  seatHeight: 0.41,
  backHeight: 0.74,
  /** 手前の端から、腰を置く所まで */
  seat: 0.35,
} as const

const BASE_TOP = 0.3
const COLOR = { base: '#bfb7a9', pad: '#c8c0b2' } as const
/** 布の模様は 30cm で 1 枚 */
export const WEAVE = [1 / SURFACES.fabric.tileSize, 1 / SURFACES.fabric.tileSize] as const

/** inner は、建物の中心から手前の端まで */
export const createSofas = (sectors: readonly Sector[], inner: number) => {
  const outer = inner + SOFA.depth
  return mergeParts(
    sectors.flatMap((sector): Part[] => [
      {
        geometry: createRoundedArc({
          inner: inner + 0.08,
          outer: outer - 0.08,
          from: sector.from + 0.006,
          to: sector.to - 0.006,
          bottom: 0,
          top: 0.12,
          bevel: 0.01,
        }),
        color: COLORS.frame,
      },
      {
        geometry: createRoundedArc({
          inner: inner + 0.01,
          outer: outer - 0.06,
          ...sector,
          bottom: 0.07,
          top: BASE_TOP,
          bevel: 0.04,
        }),
        color: COLOR.base,
        uvScale: WEAVE,
      },
      {
        geometry: createRoundedArc({
          inner: outer - SOFA.back,
          outer,
          ...sector,
          bottom: 0.07,
          top: SOFA.backHeight,
          bevel: 0.07,
        }),
        color: COLOR.base,
        uvScale: WEAVE,
      },
    ]),
    { floorY: 0 },
  )
}

/** 1 席分の座面。原点は座面の真ん中で、-z が背もたれの側。arc は 1 席分の角度 */
export const createSeatPad = (arc: number, inner: number) =>
  mergeParts([
    {
      geometry: createRoundedArc({
        inner,
        outer: inner + SOFA.depth - SOFA.back + 0.02,
        from: -arc / 2 + 0.0008,
        to: arc / 2 - 0.0008,
        bottom: BASE_TOP - 0.03,
        top: SOFA.seatHeight,
        bevel: 0.035,
      }).translate(0, -SOFA.seatHeight, inner + SOFA.seat),
      color: COLOR.pad,
      uvScale: WEAVE,
    },
  ])
