import { BOOTH, BOOTHS, type Booth } from '../../booths'
import { createBoxGeometry, type Part, placeParts } from '../../geometry'
import { at, turnTo } from '../../polar'
import { SURFACES } from '../../surfaces'

/** ベンチと机の、奥行きの真ん中と長さ */
export const MIDDLE = (BOOTH.inner + BOOTH.outer) / 2
export const LENGTH = BOOTH.outer - BOOTH.inner

/** ボックス席の左右の仕切り。原点は床の上で、-z が窓、+x が時計回りの側 */
export interface Divider {
  booth: Booth
  angle: number
  /** ベンチを付ける側 */
  side: 1 | -1
}

export const DIVIDERS = BOOTHS.flatMap((booth): Divider[] => [
  { booth, angle: booth.from, side: 1 },
  { booth, angle: booth.to, side: -1 },
])

/** その角度の、ベンチの奥行きの真ん中に置く */
export const placeAt = (parts: Part[], angle: number) =>
  placeParts(parts, at(MIDDLE, angle), turnTo(angle))

/** 木目を実寸に合わせた板 */
export const createBoard = (width: number, height: number, depth: number) =>
  createBoxGeometry([width, height, depth], SURFACES.grain.tileSize)
