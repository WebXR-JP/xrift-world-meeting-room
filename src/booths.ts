import { TOWER, WALLS } from './constants'
import { degrees } from './polar'
import type { Sector, VoiceArea } from './rooms'

/** 会議室と執務室の間の、壁もドアも無い区画。受付の左の出口の正面にある */
export const BOOTH_HALL: Sector = { from: WALLS.officeStart, to: WALLS.meetingStart }
export const BOOTH_HALL_MIDDLE = (BOOTH_HALL.from + BOOTH_HALL.to) / 2

/** 窓ぎわに並べるボックス席の、ベンチと机の大きさ */
export const BOOTH = {
  count: 3,
  /** 建物の中心から、通路の側と窓の側の端まで */
  inner: 20.25,
  outer: 21.95,
  /** 1 席分の幅と、隣の席までの間隔（角度） */
  width: degrees(6.2),
  step: degrees(10.4),
} as const

/**
 * 机の横に立った人の声も、席の人に届くようにする広さ（メートル）。
 * 体の幅があるので、机の端から 0.4m までしか近づけない
 */
const STANDING = 0.7

/** ボックス席。声は、この扇形の中にいる人どうしだけに聞こえる */
export interface Booth extends VoiceArea, Sector {
  /** 声の区切りの、建物の中心からの距離。敷物のふちとそろえる */
  inner: number
  outer: number
}

export const BOOTHS: readonly Booth[] = Array.from({ length: BOOTH.count }, (_, index) => {
  const middle = BOOTH_HALL_MIDDLE + (index - (BOOTH.count - 1) / 2) * BOOTH.step
  return {
    id: `booth-${index + 1}`,
    label: `Booth ${index + 1}`,
    hasMusic: true,
    from: middle - BOOTH.width / 2,
    to: middle + BOOTH.width / 2,
    inner: BOOTH.inner - STANDING,
    outer: TOWER.glazing,
  }
})
