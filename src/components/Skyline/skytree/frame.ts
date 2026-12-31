import type { Quads } from '../quads'
import { BLUE, SHAFT, STEEL, STEEL_BEHIND, WARM, withGlow } from './paints'
import { addBands, addStrut, getFront, getRadius, type Profile, placeOnBody } from './shape'

/** 塔の外形。立面図から測った、高さごとの半径 */
const BODY: Profile = [
  [0, 35.3],
  [40, 31.8],
  [80, 28.2],
  [120, 25.2],
  [160, 22.4],
  [200, 20.7],
  [240, 19.4],
  [280, 18.1],
  [336, 16.2],
]
/** 2 つの展望台の間 */
const NECK: Profile = [
  [388, 14.4],
  [442, 12.3],
]
const HEAD: Profile = [
  [464, 11],
  [497, 9.9],
]

/** 夜、鉄骨を照らす電球色の強さ。足元と、展望台のすぐ下が明るい */
const GLOW: Profile = [
  [0, 0.9],
  [60, 0.75],
  [150, 0.32],
  [180, 0.04],
  [296, 0.04],
  [312, 0.25],
  [336, 1],
  [388, 0.1],
  [410, 0.25],
  [442, 1],
  [464, 0.9],
  [497, 0.7],
]

interface Lattice {
  profile: Profile
  rows: number
  /** 三角形の 1 辺あたりの、柱の間の数 */
  bays: number
  width: number
}

/** 白い鉄骨の編み目。柱と横材の間に、斜めの材を互い違いに入れる */
const addLattice = (quads: Quads, { profile, rows, bays, width }: Lattice) => {
  const bottom = profile[0][0]
  const height = profile[profile.length - 1][0] - bottom
  // 上へ行くほど細かく区切る
  const getLevel = (row: number) => bottom + height * (1 - (1 - row / rows) ** 1.2)
  for (let row = 0; row < rows; row++) {
    const [from, to] = [getLevel(row), getLevel(row + 1)]
    const node = (column: number, y: number) => placeOnBody(getRadius(profile, y), column / bays, y)
    const level = getRadius(GLOW, (from + to) / 2)
    for (let column = 0; column < bays * 3; column++) {
      const isFront = getFront(node(column + 0.5, from)) > -0.1
      const paint = isFront
        ? withGlow(STEEL, WARM, level)
        : withGlow(STEEL_BEHIND, WARM, level * 0.45)
      const [low, high] = (column + row) % 2 === 0 ? [column, column + 1] : [column + 1, column]
      addStrut(quads, node(column, from), node(column, to), width, paint)
      addStrut(quads, node(column, to), node(column + 1, to), width * 0.55, paint)
      addStrut(quads, node(low, from), node(high, to), width * 0.6, paint)
    }
  }
}

/** 編み目の奥を貫く筒。夜はここだけを青く照らし、機械のある階は暗く残す */
const addShaft = (quads: Quads) =>
  addBands(quads, [
    [0, 13.5, 28, 14, SHAFT],
    [28, 14, 90, 15, withGlow(SHAFT, BLUE, 0.65)],
    [90, 15, 164, 16.4, withGlow(SHAFT, BLUE, 0.95)],
    [164, 16.4, 180, 16.4, SHAFT],
    [180, 16.8, 288, 15.8, withGlow(SHAFT, '#1c74ff', 1)],
    [288, 15, 303, 14.8, SHAFT],
    [303, 14.8, 322, 14.4, withGlow(SHAFT, BLUE, 0.8)],
    [322, 14.4, 336, 14, withGlow(SHAFT, WARM, 0.5)],
    [388, 7.5, 442, 7, withGlow(SHAFT, WARM, 0.1)],
    [464, 5, 497, 4.6, withGlow(SHAFT, WARM, 0.3)],
  ])

export const addFrame = (quads: Quads) => {
  addShaft(quads)
  addLattice(quads, { profile: BODY, rows: 20, bays: 5, width: 2.5 })
  addLattice(quads, { profile: NECK, rows: 5, bays: 4, width: 2 })
  addLattice(quads, { profile: HEAD, rows: 3, bays: 4, width: 1.9 })
}
