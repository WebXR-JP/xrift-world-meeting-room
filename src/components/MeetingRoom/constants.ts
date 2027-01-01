import { ROOM_MIDDLE, TOWER } from '../../constants'
import { SLAT_WALL_WIDTH } from '../SlatWall/slats'

const WIDTH = 3.4
const HEIGHT = (WIDTH * 9) / 16

/** 2 つの会議室の間の壁の、縦格子の真ん中に掛けるディスプレイ */
export const DISPLAY = {
  /** 下の収納との間を、少し空ける */
  y: 0.8 + HEIGHT / 2,
  width: WIDTH,
  height: HEIGHT,
  /** 縦格子から画面までのすき間 */
  wallGap: 0.08,
  /** 枠の太さ */
  bar: 0.022,
  /** 16:9 でない画面を映したときに、余った所から縦格子を見せない */
  hasBacking: true,
} as const

/** 縦格子の廊下側の端。壁の上の場所は、建物の中心からの距離で決める */
const SLATS_START = ROOM_MIDDLE - SLAT_WALL_WIDTH / 2

/** 時計は、ディスプレイの端と縦格子の端の真ん中に掛ける */
export const CLOCK_DISTANCE = (SLATS_START + ROOM_MIDDLE - WIDTH / 2) / 2

/** 聞こえ方のボードは、廊下のガラスと縦格子の間の、黒い壁の真ん中に掛ける */
export const BOARD = { distance: (TOWER.front + SLATS_START) / 2, y: 1.6, scale: 0.65 } as const
