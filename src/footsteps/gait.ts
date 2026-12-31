import type { PlayerMovement } from '@xrift/world-components'

/** 本体が PlayerMovement に載せているが、型にはまだ無いもの。無ければ、立って歩いているとみなす */
export type Movement = PlayerMovement & { isCrouching?: boolean; isFlying?: boolean }

interface Gait {
  /** 歩く動きが 1 周する秒数 */
  cycle: number
  /** 1 周の中で、左右の足が床に着く秒 */
  contacts: readonly [number, number]
}

/**
 * XRift のアバターの歩く動き（public/animations）で、足が床に着く時刻。
 * 動きの速さは移動の速さによらず一定なので、歩き始めからの秒数だけで足音をそろえられる
 */
const GAITS = {
  forward: { cycle: 0.8333, contacts: [0.254, 0.671] },
  backward: { cycle: 0.5667, contacts: [0.217, 0.483] },
  sideways: { cycle: 0.6667, contacts: [0.237, 0.571] },
  crouching: { cycle: 1.0333, contacts: [0.246, 0.813] },
} as const satisfies Record<string, Gait>

type GaitName = keyof typeof GAITS

/** これより動いていなければ、壁に向かって足踏みしているとみなす（メートル） */
const SHORTEST_STEP = 0.15

export interface Walk {
  gait: GaitName | null
  /** この歩き方を始めてからの秒数 */
  seconds: number
  /** 最後に着いたのが左足か */
  isLeftFoot: boolean
  /** 前の一歩の位置 */
  x: number
  z: number
}

export const createWalk = (): Walk => ({ gait: null, seconds: 0, isLeftFoot: false, x: 0, z: 0 })

/** 前後と左右の両方へ動くときは前後を優先する。本体が歩く動きを選ぶ決まりと同じ */
export const chooseGait = (movement: Movement, isTurnedToMove = false): GaitName | null => {
  const { direction, horizontalSpeed, isCrouching, isFlying } = movement
  if (horizontalSpeed === 0 || isFlying) return null
  if (isCrouching) return 'crouching'
  // 三人称では、体が進む方を向いて前へ走る
  if (isTurnedToMove) return 'forward'
  if (Math.abs(direction.x) > Math.abs(direction.z)) return 'sideways'
  return direction.z > 0 ? 'backward' : 'forward'
}

const countContacts = ({ cycle, contacts }: Gait, seconds: number) =>
  contacts.reduce(
    (count, contact) => count + Math.max(0, Math.floor((seconds - contact) / cycle) + 1),
    0,
  )

/** 歩きを delta 秒だけ進め、その間に足が床に着いたかを返す */
export const advanceWalk = (
  walk: Walk,
  { x, z }: { x: number; z: number },
  gait: GaitName | null,
  delta: number,
): boolean => {
  if (gait !== walk.gait) {
    walk.gait = gait
    walk.seconds = 0
    walk.x = x
    walk.z = z
  }
  if (!gait) return false

  const before = countContacts(GAITS[gait], walk.seconds)
  walk.seconds += delta
  const after = countContacts(GAITS[gait], walk.seconds)
  if (after === before) return false

  const distance = Math.hypot(x - walk.x, z - walk.z)
  walk.x = x
  walk.z = z
  walk.isLeftFoot = after % 2 === 1
  return distance > SHORTEST_STEP
}
