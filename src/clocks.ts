import { CLOCK_DISTANCE } from './components/MeetingRoom/constants'
import { SLAT_DEPTH } from './components/SlatWall/slats'
import { ROOM_MIDDLE, TOWER, WALLS } from './constants'
import { at, degrees } from './polar'

type Vector = [number, number, number]

/**
 * 黒い文字盤（dial）と、受付の金物に合わせて縁を真ちゅうにしたもの（brass）。
 * 広い壁には枠も文字盤も付けず、目盛りと針だけを付ける（onWood・onDark）
 */
export type ClockLook = 'dial' | 'brass' | 'onWood' | 'onDark'

export interface ClockPlace {
  /** 壁に付く面の真ん中 */
  position: Vector
  /** 文字盤を向ける y 軸の回転 */
  yaw: number
  radius: number
  look: ClockLook
}

interface WallPlace {
  /** 部屋を分ける壁の角度 */
  angle: number
  /** 時計回りの側の面なら 1、反対の面なら -1 */
  side: -1 | 1
  /** 建物の中心からの距離 */
  distance: number
  y: number
  radius: number
  look: ClockLook
  /** 壁から浮かせる分。縦格子の上に掛けるとき */
  depth?: number
}

/** 部屋を分ける壁に掛ける */
const onWall = ({ angle, side, distance, y, depth = 0, ...clock }: WallPlace): ClockPlace => {
  const yaw = (side * Math.PI) / 2 - angle
  const out = TOWER.wallThickness / 2 + depth
  const [x, , z] = at(distance, angle)
  return { position: [x + Math.sin(yaw) * out, y, z + Math.cos(yaw) * out], yaw, ...clock }
}

/** 時計を掛ける所。ここに足すと増える */
export const CLOCKS: readonly ClockPlace[] = [
  // 受付のロゴの上
  { position: at(TOWER.shelfFront - 0.03, 0, 3.21), yaw: 0, radius: 0.44, look: 'brass' },
  // 会議室のディスプレイの横
  ...([-1, 1] as const).map((side) =>
    onWall({
      angle: WALLS.middle,
      side,
      distance: CLOCK_DISTANCE,
      y: 2.06,
      radius: 0.27,
      look: 'dial',
      depth: SLAT_DEPTH,
    }),
  ),
  // 執務室のボードの横
  onWall({
    angle: WALLS.officeEnd,
    side: 1,
    distance: ROOM_MIDDLE - 2.6,
    y: 2.12,
    radius: 0.27,
    look: 'dial',
  }),
  // 発表ステージ。登壇者から見える、客席の側の壁
  onWall({
    angle: WALLS.stageStart,
    side: 1,
    distance: ROOM_MIDDLE + 3.75,
    y: 2.5,
    radius: 0.6,
    look: 'onDark',
  }),
  // ラウンジ
  onWall({
    angle: WALLS.stageEnd,
    side: 1,
    distance: ROOM_MIDDLE + 2.05,
    y: 2.06,
    radius: 0.27,
    look: 'dial',
  }),
  // ボックス席の手前の、木の壁
  onWall({
    angle: WALLS.meetingStart,
    side: -1,
    distance: ROOM_MIDDLE - 1.2,
    y: 2.15,
    radius: 0.68,
    look: 'onWood',
  }),
]

const TURN = degrees(360)
const HOUR = 3_600_000

/** その時刻の針の角度。12 時が 0 で、時計回り。どの針も止めずに、なめらかに進める */
export const getHandAngles = (time: number) => {
  const turnEvery = (period: number) => ((time % period) / period) * TURN
  return { hour: turnEvery(HOUR * 12), minute: turnEvery(HOUR), second: turnEvery(60_000) }
}

/** 全員でそろえた時刻を、見ている人の地域の時刻にする */
export const toLocalTime = (time: number) => time - new Date(time).getTimezoneOffset() * 60_000
