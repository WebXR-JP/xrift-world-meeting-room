import { DOOR, TOWER } from './constants'
import { toPolar } from './polar'

/** 部屋の入り口の場所 */
export interface Entrance {
  /** ドアの真ん中の角度 */
  angle: number
  /** ドアから見て、部屋を分ける壁が時計回りの側なら 1、反対なら -1。ドアは壁と反対の側へ開く */
  side: -1 | 1
}

/** ドアの幅の角度 */
export const DOOR_ARC = DOOR.width / TOWER.front

/** 人が近づいたとみなす、ドアからの距離。走ってきても開くのが間に合う広さにする */
const NEAR = { across: 1, outward: 2 } as const
/** ドアの板と体が重なりうる、ドアからの距離 */
const DOORWAY = { across: 1.2, outward: 0.6 } as const

/** ドアの真ん中から見た位置 */
interface DoorSpot {
  /** 横のずれ。時計回りがプラス */
  across: number
  /** 前後のずれ。廊下側がプラス、部屋の中がマイナス */
  outward: number
}

export const toDoorSpot = ({ angle }: Entrance, position: { x: number; z: number }): DoorSpot => {
  const place = toPolar(position)
  return {
    across: (place.angle - angle) * TOWER.front,
    outward: TOWER.front - place.radius,
  }
}

const isWithin = (area: typeof NEAR | typeof DOORWAY, { across, outward }: DoorSpot) =>
  Math.abs(across) < area.across && Math.abs(outward) < area.outward

/** その人は通れるか。ロック中は、部屋から出る人だけ */
const canPass = ({ outward }: DoorSpot, isLocked: boolean) => !isLocked || outward < 0

/** その人の前でドアを開けるか */
export const opensFor = (spot: DoorSpot, isLocked: boolean): boolean =>
  isWithin(NEAR, spot) && canPass(spot, isLocked)

interface DoorState {
  wasSolid: boolean
  isOpen: boolean
  isLocked: boolean
}

/** 自分がドアにぶつかるか。ほかの人のために開いていても、ロック中に外から入ろうとすればぶつかる */
export const isSolidFor = (
  mySpot: DoorSpot,
  { wasSolid, isOpen, isLocked }: DoorState,
): boolean => {
  if (isOpen && canPass(mySpot, isLocked)) return false
  // 体と重なった所に急に壁を出すと弾き飛ばされるので、離れるのを待つ
  return wasSolid || !isWithin(DOORWAY, mySpot)
}
