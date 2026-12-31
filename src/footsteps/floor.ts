import { TIERS } from '../components/StageRoom/constants'
import { STAGE, STAGE_FLOOR_Y, TOWER } from '../constants'
import { toHall } from '../hall'
import { degrees, toPolar } from '../polar'
import { findPlace } from '../rooms'

/** 足音の変わる床の素材 */
export type FloorKind = 'tile' | 'carpet' | 'wood'

export interface Floor {
  kind: FloorKind
  height: number
}

/** 声を区切らない所に敷いた、じゅうたんの範囲 */
export const RUG_AREAS = [
  // ラウンジの、窓に沿った所
  {
    inner: TOWER.glazing - 6.5,
    outer: TOWER.glazing - 0.9,
    from: degrees(143),
    to: degrees(217),
  },
  // ボックス席の手前の、ソファの所
  { inner: 14, outer: 17.7, from: degrees(-54.5), to: degrees(-25.5) },
] as const

const isOnRug = (position: { x: number; z: number }) => {
  const { radius, angle } = toPolar(position)
  return RUG_AREAS.some(({ inner, outer, from, to }) => {
    // 真後ろをまたぐ範囲があるので、範囲の始まりより後の角度にそろえて比べる
    const turned = angle < from ? angle + Math.PI * 2 : angle
    return radius > inner && radius < outer && turned < to
  })
}

/** その位置の床。部屋とボックス席はじゅうたん、壇とその手前の段は木、ほかはタイル */
export const findFloor = (position: { x: number; z: number }): Floor => {
  const { area } = findPlace(position)
  if (!area) return { kind: isOnRug(position) ? 'carpet' : 'tile', height: 0 }
  if (!area.hasStage) return { kind: 'carpet', height: 0 }

  const { z } = toHall(position)
  if (z < STAGE.depth) return { kind: 'wood', height: STAGE_FLOOR_Y }
  if (z < STAGE.depth + STAGE.stepDepth) return { kind: 'wood', height: STAGE.stepHeight }
  // 客席の段は重ねてあるので、いちばん上に出ている段の高さになる
  const tops = TIERS.filter(({ from, to }) => z > from && z < to).map(({ top }) => top)
  return { kind: 'carpet', height: Math.max(0, ...tops) }
}

/** 床からこれより離れていれば、跳んだり飛んだりしている。段を下りる間は離れたとみなさない（メートル） */
const TOUCHING = 0.3

export const isTouching = (floor: Floor, y: number) => y - floor.height < TOUCHING
