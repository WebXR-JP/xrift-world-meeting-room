import { BoxGeometry } from 'three'
import { TOWER } from '../../constants'
import { getTopLight, mergeParts, type Part } from '../../geometry'
import { SURFACES } from '../../surfaces'

/** 格子の手前の面。この上に物を付けるときは、ここまで浮かせる */
export const SLAT_DEPTH = 0.05
export const SLAT_PITCH = 0.085
/** 上のすき間に、壁を照らす照明を仕込む */
export const SLAT_TOP = TOWER.height - 0.14
/** 会議室の縦格子の幅 */
export const SLAT_WALL_WIDTH = 6.4

const WIDTH = 0.05
/** 裏板の厚み */
const BACKING = 0.01
/** 木目が縦に通るよう、横に寝かせた形で作って立てる。上ほど明るくするので、長さの向きに刻んでおく */
const BAR = new BoxGeometry(SLAT_TOP, WIDTH, SLAT_DEPTH - BACKING, 6, 1, 1)
const GRAIN = [SLAT_TOP / SURFACES.grain.tileSize, WIDTH / SURFACES.grain.tileSize] as const

const TONES = {
  /** 会議室の画面の後ろ */
  oak: ['#ad9270', '#a08562'],
  /** 発表ステージの横の壁。画面より目立たないよう暗くする */
  charcoal: ['#3b3d42', '#46484d'],
} as const
export type SlatTone = keyof typeof TONES

interface Slat {
  /** 床の上の位置（壁から半分の厚みだけ浮かせた、棒の真ん中） */
  position: readonly [number, number]
  yaw: number
}

/** 縦の棒を並べて 1 つにまとめる */
export const createSlats = (slats: readonly Slat[], tone: SlatTone, backing: Part[] = []) => {
  const [main, accent] = TONES[tone]
  return mergeParts(
    [
      ...backing,
      ...slats.map(
        ({ position: [x, z], yaw }, index): Part => ({
          geometry: BAR,
          color: index % 4 ? main : accent,
          position: [x, SLAT_TOP / 2, z],
          rotation: [0, yaw, Math.PI / 2],
          uvScale: GRAIN,
          uvShift: [(index * 0.37) % 1, (index * 0.61) % 1],
        }),
      ),
    ],
    { floorY: 0, getLight: getTopLight },
  )
}
/** 棒の真ん中の、壁からの距離 */
export const SLAT_CENTER = (SLAT_DEPTH + BACKING) / 2
