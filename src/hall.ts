import { at, degrees } from './polar'

/**
 * 発表ステージの部屋の中の置き方。円い建物の角度のままだと、客席から壇が斜めに見えるので、
 * 壇と客席だけを、まっすぐ向かい合わせに置き直す。
 * 原点はスクリーンの真下の床で、+z が客席、+x が廊下側
 */
export const HALL = { origin: at(16.94, degrees(130)), yaw: degrees(161) } as const

type Vector = [number, number, number]

const [ORIGIN_X, , ORIGIN_Z] = HALL.origin
const COS = Math.cos(HALL.yaw)
const SIN = Math.sin(HALL.yaw)

/** 部屋の中の位置を、床の上の位置にする */
export const fromHall = (x: number, z: number, y = 0): Vector => [
  ORIGIN_X + x * COS + z * SIN,
  y,
  ORIGIN_Z - x * SIN + z * COS,
]

export const toHall = (position: { x: number; z: number }) => {
  const x = position.x - ORIGIN_X
  const z = position.z - ORIGIN_Z
  return { x: x * COS - z * SIN, z: x * SIN + z * COS }
}
