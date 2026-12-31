import { at, degrees } from '../../polar'
import { GROUND_Y } from './constants'
import type { Quads } from './quads'

const GLASSES = ['#e4eef4', '#cfe0ea', '#dfe6e6', '#bccdd9'] as const

/** 地平線より高い、目印のビル。角度・距離・幅・奥行き・高さ */
const TOWERS: readonly [number, number, number, number, number][] = [
  // 新宿
  [20, 1750, 46, 40, 232],
  [22.5, 1900, 42, 42, 215],
  [24.4, 1720, 30, 44, 243],
  [27, 1800, 44, 30, 238],
  [29.2, 1680, 40, 40, 210],
  [32, 1850, 50, 40, 248],
  [34.5, 1760, 38, 38, 204],
  // 渋谷
  [-19, 1500, 44, 40, 230],
  [-16.4, 1620, 36, 34, 184],
  [-12, 1560, 40, 36, 192],
  // 虎ノ門・汐留
  [70, 1150, 44, 38, 208],
  [79, 1280, 40, 36, 190],
  [84, 1200, 34, 44, 222],
  [91, 1050, 46, 34, 214],
  [97, 1400, 44, 44, 235],
  [101, 1180, 38, 34, 188],
  [118, 760, 44, 34, 236],
  [124, 860, 36, 40, 206],
  [139, 640, 48, 42, 288],
  [146, 1300, 40, 40, 196],
  // 品川
  [237, 1700, 46, 36, 186],
  [240.5, 1600, 40, 40, 178],
  [244, 1780, 44, 34, 192],
  // 近くのビル
  [-32, 330, 34, 28, 168],
  [52, 400, 36, 32, 182],
  [-128, 560, 36, 30, 176],
  [189, 1350, 34, 34, 172],
]

export const TOWER_LOTS = TOWERS.map(([angle, distance, width, depth, height], index) => {
  const [x, , z] = at(distance, degrees(angle))
  return { x, z, width, depth, height, yaw: -degrees(angle) + 0.35 + (index % 3) * 0.3 }
})

/** 上へ向かって細くなる塔に、頭の設備を載せる */
export const addTowers = ({ addBox }: Quads) => {
  TOWER_LOTS.forEach((tower, index) => {
    const wall = GLASSES[index % GLASSES.length]
    const facade = index % 4 === 3 ? 'offices' : 'glass'
    const crown = index % 3 === 0 ? 0.16 : 0.05
    const body = tower.height * (1 - crown)
    addBox({ ...tower, y: GROUND_Y, height: body, wall, roof: '#c9ccca', facade })
    addBox({
      ...tower,
      y: GROUND_Y + body,
      width: tower.width * 0.74,
      depth: tower.depth * 0.74,
      height: tower.height * crown,
      wall,
      roof: '#c9ccca',
      facade,
    })
  })
}
