import { createArcBox } from '../../arcs'
import { COLORS } from '../../constants'
import type { Part } from '../../geometry'
import { at } from '../../polar'
import type { Random } from '../../random'
import type { Sector } from '../../rooms'
import { createBlade, createBroadLeaf } from '../Plant/foliage'

/** 弧に沿った植え込みの箱 */
export interface Planter extends Sector {
  inner: number
  outer: number
  height: number
}

export const createPlanterBox = (
  { inner, outer, height, from, to }: Planter,
  color = '#d3d4d1',
): Part[] => [
  { geometry: createArcBox({ inner, outer, from, to, bottom: 0, top: height }), color },
  {
    geometry: createArcBox({
      inner: inner + 0.025,
      outer: outer - 0.025,
      from: from + 0.005,
      to: to - 0.005,
      bottom: height - 0.02,
      top: height + 0.004,
    }),
    color: COLORS.walnut,
  },
]

export const createPlanterGreens = (
  { inner, outer, height, from, to }: Planter,
  count: number,
  random: Random,
): Part[] =>
  Array.from({ length: count }, (_, index): Part => {
    const angle = from + 0.02 + (to - from - 0.04) * random()
    const leaf = {
      position: at(inner + 0.07 + random() * (outer - inner - 0.14), angle, height),
      angle: random() * Math.PI * 2,
      tilt: 0.1 + random() * 0.85,
      size: 0.26 + random() * 0.26,
    }
    return index % 4
      ? createBlade(leaf, random)
      : createBroadLeaf({ ...leaf, size: leaf.size * 0.75 }, random)
  })
