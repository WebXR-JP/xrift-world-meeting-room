import { at } from '../../polar'
import { GROUND_Y, TOKYO_TOWER } from './constants'
import type { Point, Quads } from './quads'

const ORANGE = '#ee5128'
const WHITE = '#fbf6ee'
/** 近くの物と同じくらいはっきり見せる */
const HAZE = 0.45

const { height: HEIGHT } = TOKYO_TOWER
const [CENTER_X, , CENTER_Z] = at(TOKYO_TOWER.distance, TOKYO_TOWER.angle)
/** 塔の向き。角を少しこちらへ向けて、2 つの面を見せる */
const YAW = -TOKYO_TOWER.angle + 0.5

/** 塔の高さごとの、中心から角までの横の広がり。下ほど急に広がる */
const WIDTHS: readonly [number, number][] = [
  [0, 46],
  [20, 36],
  [45, 27.5],
  [75, 20.5],
  [110, 14.8],
  [150, 10.6],
  [200, 7.2],
  [250, 4.6],
  [262, 3],
]
const getHalf = (y: number) => {
  const index = WIDTHS.findIndex(([top]) => top >= y)
  if (index <= 0) return WIDTHS[index === 0 ? 0 : WIDTHS.length - 1][1]
  const [fromY, from] = WIDTHS[index - 1]
  const [toY, to] = WIDTHS[index]
  return from + ((to - from) * (y - fromY)) / (toY - fromY)
}

/** 橙と白を、上から順に 7 つに塗り分ける */
const getColor = (y: number) => (Math.floor((y / HEIGHT) * 7) % 2 === 0 ? ORANGE : WHITE)

/** 夜のライトアップ。下から照らすので、足元ほど明るい */
const getLamp = (y: number) => ({
  lamp: Math.floor((y / HEIGHT) * 7) % 2 === 0 ? '#ff7a1e' : '#ffb35c',
  lampLevel: 1 - (y / HEIGHT) * 0.35,
})

const place = (across: number, y: number, along: number): Point => [
  CENTER_X + Math.cos(YAW) * across + Math.sin(YAW) * along,
  GROUND_Y + y,
  CENTER_Z - Math.sin(YAW) * across + Math.cos(YAW) * along,
]

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const
const getCorner = (index: number, y: number): Point => {
  const [across, along] = CORNERS[index % 4]
  return place(across * getHalf(y), y, along * getHalf(y))
}

/** 筋交いを入れる高さ。上へ行くほど細かく区切る */
const LEVELS = [
  0, 20, 38, 54, 69, 83, 96, 108, 119, 130, 141, 160, 171, 182, 193, 204, 215, 226, 237, 247, 262,
]

const addFrame = ({ addBeam }: Quads) => {
  LEVELS.slice(1).forEach((top, index) => {
    const bottom = LEVELS[index]
    const middle = (top + bottom) / 2
    const paint = { color: getColor(middle), haze: HAZE, ...getLamp(middle) }
    // 筋交いを少し暗くして、柱を目立たせる
    const brace = { ...paint, lampLevel: paint.lampLevel * 0.5 }
    const thickness = 4.2 - (top / 262) * 2.4
    for (let corner = 0; corner < 4; corner++) {
      addBeam(getCorner(corner, bottom), getCorner(corner, top), thickness, paint)
      addBeam(getCorner(corner, top), getCorner(corner + 1, top), thickness * 0.5, paint)
      // 足元は、脚と脚の間を大きく空ける
      if (index === 0) continue
      addBeam(getCorner(corner, bottom), getCorner(corner + 1, top), thickness * 0.42, brace)
      addBeam(getCorner(corner + 1, bottom), getCorner(corner, top), thickness * 0.42, brace)
    }
  })
}

const addBlock = (
  { addBox }: Quads,
  y: number,
  size: number,
  height: number,
  color: string,
  glow: { lamp: string; lampLevel: number } = getLamp(y),
) =>
  addBox({
    x: CENTER_X,
    y: GROUND_Y + y,
    z: CENTER_Z,
    width: size,
    depth: size,
    height,
    yaw: YAW,
    wall: color,
    roof: color,
    haze: HAZE,
    ...glow,
  })

/** 展望台の窓からもれる明かり */
const DECK_LAMP = { lamp: '#fff0d2', lampLevel: 1 }
const DECK_RIM = { lamp: '#ff9c48', lampLevel: 0.6 }

export const addTokyoTower = (quads: Quads) => {
  addFrame(quads)
  // 真ん中を通るエレベーター
  addBlock(quads, 0, 8, 145, '#d9603c', { lamp: '#ff6a18', lampLevel: 0.55 })
  // 足元の建物
  addBlock(quads, 0, 52, 17, '#e9e5dc', { lamp: '#ffc98a', lampLevel: 0.4 })
  // 2 階建てのメインデッキ。窓を帯で見せる
  addBlock(quads, 143, 27, 3, WHITE, DECK_RIM)
  addBlock(quads, 146, 25.6, 3.4, '#4d6272', DECK_LAMP)
  addBlock(quads, 149.4, 27, 2.2, WHITE, DECK_RIM)
  addBlock(quads, 151.6, 25.6, 3.4, '#4d6272', DECK_LAMP)
  addBlock(quads, 155, 27, 3.4, WHITE, DECK_RIM)
  // トップデッキ
  addBlock(quads, 247, 12, 2, WHITE, DECK_RIM)
  addBlock(quads, 249, 11.4, 3.2, '#4d6272', DECK_LAMP)
  addBlock(quads, 252.2, 12.4, 2.4, WHITE, DECK_RIM)
  // アンテナ
  addBlock(quads, 262, 4.6, 24, WHITE)
  addBlock(quads, 286, 3.2, 26, ORANGE)
  addBlock(quads, 312, 1.9, HEIGHT - 312, ORANGE)
}
