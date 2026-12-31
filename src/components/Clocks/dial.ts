import { BoxGeometry, CircleGeometry, CylinderGeometry, TorusGeometry } from 'three'
import type { ClockLook, ClockPlace } from '../../clocks'
import { ACCENTS, COLORS } from '../../constants'
import { createContacts, mergeParts, type Part } from '../../geometry'
import { degrees } from '../../polar'

type Clock = Pick<ClockPlace, 'radius' | 'look'>

interface Colors {
  /** 目盛りと、時と分の針 */
  ink: string
  second: string
  /** 目盛りと針の太さ。壁に直接付ける時計は、離れて見るので太くする */
  weight: number
  /** 文字盤の縁。無ければ、壁に直接付ける */
  rim?: string
}

const IVORY = '#efece4'
export const LOOKS: Record<ClockLook, Colors> = {
  dial: { ink: IVORY, second: ACCENTS.mustard, weight: 1.2, rim: COLORS.frame },
  brass: { ink: IVORY, second: ACCENTS.mustard, weight: 1.2, rim: COLORS.brass },
  onWood: { ink: COLORS.frame, second: ACCENTS.rust, weight: 1.3 },
  onDark: { ink: IVORY, second: ACCENTS.mustard, weight: 1.5 },
}

const FACE = '#17191c'
/** 文字盤の厚み */
const THICKNESS = 0.026
const RIM = 0.008
/** 目盛りの厚み。壁に直接付ける時計は、針を壁から浮かせる分も兼ねる */
const MARK = { onFace: 0.002, onWall: 0.014 } as const
/** 真ん中の留め具の高さ。どの針よりも手前に出す */
const PIN_HEIGHT = 0.014

/** 針が回る面の、壁からの高さ */
export const getHandsZ = (look: ClockLook) =>
  LOOKS[look].rim ? THICKNESS + MARK.onFace : MARK.onWall

/** 時刻の目盛り。3 時間ごとに長くする */
const createMark = ({ radius, look }: Clock, hour: number): Part => {
  const { ink, weight, rim } = LOOKS[look]
  const angle = degrees(hour * 30)
  const length = radius * (hour % 3 === 0 ? 0.2 : 0.1)
  const distance = radius * (rim ? 0.88 : 1) - length / 2
  const depth = rim ? MARK.onFace : MARK.onWall
  return {
    geometry: new BoxGeometry(radius * 0.028 * weight, length, depth),
    color: ink,
    position: [
      Math.sin(angle) * distance,
      Math.cos(angle) * distance,
      (rim ? THICKNESS : 0) + depth / 2,
    ],
    rotation: [0, 0, -angle],
  }
}

const createFace = (radius: number, rim: string): Part[] => [
  {
    geometry: new CylinderGeometry(radius, radius, THICKNESS, 56, 1, true),
    color: rim,
    position: [0, 0, THICKNESS / 2],
    rotation: [Math.PI / 2, 0, 0],
  },
  {
    geometry: new TorusGeometry(radius, RIM, 8, 56),
    color: rim,
    position: [0, 0, THICKNESS],
  },
  {
    geometry: new CircleGeometry(radius, 56),
    color: FACE,
    position: [0, 0, THICKNESS],
  },
]

/** 針の無い時計。原点は、壁に付く面の真ん中 */
export const createDial = (clock: Clock) => {
  const { radius, look } = clock
  const { rim, second } = LOOKS[look]
  const height = getHandsZ(look) + PIN_HEIGHT
  return mergeParts(
    [
      ...(rim ? createFace(radius, rim) : []),
      ...Array.from({ length: 12 }, (_, hour) => createMark(clock, hour)),
      {
        geometry: new CylinderGeometry(radius * 0.04, radius * 0.04, height, 20),
        color: second,
        position: [0, 0, height / 2],
        rotation: [Math.PI / 2, 0, 0],
      },
    ],
    { isPlain: true },
  )
}

/** 壁に落ちる陰。照明が上にあるので、少し下へずらす */
export const createDialShadow = (radius: number) =>
  createContacts([{ center: [0, 0.012], size: [radius * 2, radius * 2], isRound: true }], 0.002, {
    reach: 0.06,
    darkest: 0.34,
  }).rotateX(Math.PI / 2)
