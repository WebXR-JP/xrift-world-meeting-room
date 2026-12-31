import { findPlace } from '../rooms'

interface Spot {
  x: number
  z: number
}

/** 自分の足音の大きさ。会話のじゃまをしないよう控えめにする */
export const OWN_VOLUME = 0.08
/** 自分の左右の足の、わずかな左右の差 */
export const OWN_PAN = 0.1
/** しゃがんで歩くと忍び足になる */
export const CROUCHING_RATE = 0.35

/** すぐ隣の人の足音の大きさ */
const NEARBY_VOLUME = 0.08
/** ここまでは隣の人の大きさのまま聞こえる（メートル） */
const NEARBY = 1.5
/** ここまで離れると聞こえない（メートル） */
const FARTHEST = 14
/** 真横の人でも、反対の耳から少し聞こえるようにする */
const WIDEST_PAN = 0.7

/** 相手の足音の大きさ。声と同じで、部屋や席が違えば聞こえない */
export const getTheirVolume = (mine: Spot, theirs: Spot): number => {
  const distance = Math.hypot(theirs.x - mine.x, theirs.z - mine.z)
  if (distance >= FARTHEST) return 0
  if (findPlace(mine).area?.id !== findPlace(theirs).area?.id) return 0
  const near = Math.max(NEARBY, distance)
  return NEARBY_VOLUME * (NEARBY / near) * (1 - (near - NEARBY) / (FARTHEST - NEARBY))
}

/** 相手が左右のどちらにいるか。-1 が左、1 が右。right は、見ている向きから見た右 */
export const getTheirPan = (mine: Spot, theirs: Spot, right: Spot): number => {
  const x = theirs.x - mine.x
  const z = theirs.z - mine.z
  // すぐ近くでは左右がはっきりしないので、1m より内側は真ん中へ寄せる
  return (WIDEST_PAN * (x * right.x + z * right.z)) / Math.max(1, Math.hypot(x, z))
}
