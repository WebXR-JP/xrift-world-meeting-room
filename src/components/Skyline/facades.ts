import { NearestFilter } from 'three'
import { createColorTexture, noise, random } from '../../textures/core'

/**
 * 外壁の模様。1 枚の画像を縦に 4 つに分け、集合住宅・オフィス・ガラス張り・無地を並べる。
 * 1 枚にまとめると、街全体を 1 回で描ける。模様は上下にだけ繰り返す。
 * windows は柱と柱の間の窓の数、lamp は窓の映り込みやすさ（下の数字）を夜の窓の明るさにそろえる倍率
 */
export const FACADES = {
  homes: { strip: 0, floorHeight: 3.2, floors: 10, windows: 1, lamp: 5 },
  offices: { strip: 1, floorHeight: 4, floors: 8, windows: 2, lamp: 2.2 },
  glass: { strip: 2, floorHeight: 4, floors: 8, windows: 2, lamp: 1.1 },
} as const

export type Facade = keyof typeof FACADES

/** 頂点の色は 1 までしか持てないので、夜の明かりはこの数で割って渡し、描くときに戻す */
export const LAMP_SCALE = 5

/** 赤・緑・青と、空の映り込みやすさ */
type Texel = [number, number, number, number]

const gray = (value: number, shine = 0): Texel => [value, value, value, shine]
/** 窓ガラス。部屋ごとに明るさを少し変える */
const pane = (value: number, shine: number): Texel => [
  value * 0.82,
  value * 0.97,
  value * 1.12,
  shine,
]

/** ベランダの手すりと、奥の窓 */
const homes = (u: number, v: number): Texel => {
  const x = (u * 8) % 1
  const y = (v * 10) % 1
  if (y > 0.92) return gray(1)
  if (x < 0.07) return gray(0.84)
  if (y < 0.36) return gray(0.93)
  if (x > 0.2 && x < 0.88) {
    return pane(0.3 + random(Math.floor(u * 8), Math.floor(v * 10), 41) * 0.26, 0.2)
  }
  return gray(0.56)
}

/** 横に長い窓 */
const offices = (u: number, v: number): Texel => {
  const x = (u * 16) % 1
  const y = (v * 8) % 1
  if (y < 0.3 || y > 0.88) return gray(y > 0.88 && y < 0.92 ? 0.78 : 0.96)
  if (x < 0.13) return gray(0.86)
  // 下ろしたブラインドは明るく見える
  const blind = random(Math.floor(u * 16), Math.floor(v * 8), 42)
  if (blind > 0.82 && y > 0.5) return gray(0.72, 0.15)
  return pane(0.28 + blind * 0.14, 0.4)
}

/** 全面のガラス */
const glass = (u: number, v: number): Texel => {
  const x = (u * 16) % 1
  const y = (v * 8) % 1
  if (x < 0.1) return gray(0.82, 0.2)
  if (y < 0.2) return pane(0.46, 0.3)
  return pane(0.3 + random(Math.floor(u * 16), Math.floor(v * 8), 43) * 0.12, 0.7)
}

const STRIPS = [homes, offices, glass, () => gray(1)] as const

export const createFacadeTexture = () =>
  createColorTexture((u, v) => STRIPS[Math.floor(u * 4)]((u * 4) % 1, v), 1024, 320)

/** 夜の窓の図の、1 辺の窓の数。左半分が住宅、右半分がオフィス */
export const ROOMS_SIZE = 128

const LAMPS = {
  homes: [
    [1, 0.72, 0.4],
    [1, 0.82, 0.58],
    [1, 0.62, 0.3],
    [0.86, 0.92, 1],
  ],
  offices: [
    [1, 0.9, 0.72],
    [0.9, 0.95, 1],
    [1, 0.96, 0.88],
    [1, 0.84, 0.6],
  ],
} as const

/** 部屋の明かり。住宅はまばらに、オフィスは階ごとにまとまって点く */
const roomLight = (u: number, v: number) => {
  const column = Math.floor(u * ROOMS_SIZE)
  const row = Math.floor(v * ROOMS_SIZE)
  const isHome = u < 0.5
  const chance = isHome
    ? 0.2 + noise(u, v, 16, 16, 81) * 0.4
    : random(0, row, 82) < 0.3
      ? 0.88
      : noise(u, v, 16, 32, 83) ** 2 * 0.62
  if (random(column, row, 84) > chance) return [0, 0, 0, 1]
  const tones = LAMPS[isHome ? 'homes' : 'offices']
  // オフィスは、同じ階の照明の色がそろう
  const [r, g, b] = tones[Math.floor(random(isHome ? column : column >> 3, row, 85) * tones.length)]
  // オフィスは、階ごとに明るさをそろえて、少しだけムラを付ける
  const level = isHome
    ? 0.35 + random(column, row, 86) * 0.5
    : 0.45 + random(1, row, 87) * 0.35 + random(column, row, 86) * 0.15
  return [r * level, g * level, b * level, 1]
}

/** 夜の窓の図。1 画素が 1 部屋で、建物ごとに切り取る場所を変えて使う */
export const createRoomTexture = () => {
  const texture = createColorTexture(roomLight, ROOMS_SIZE, ROOMS_SIZE)
  texture.magFilter = NearestFilter
  return texture
}
