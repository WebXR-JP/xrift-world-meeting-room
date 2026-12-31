import { degrees } from './polar'

/**
 * 高層ビルの 1 フロア（メートル）。真ん中の円い受付を、廊下・部屋・窓の順に丸く囲む。
 * どれも建物の中心からの距離
 */
export const TOWER = {
  /** 受付の棚の表 */
  shelfFront: 7.2,
  /** 受付の棚の背 */
  shelfBack: 7.56,
  /** 受付を囲む壁の、廊下側の面 */
  core: 7.9,
  /** 廊下と部屋の境目のガラス */
  front: 12,
  /** 窓 */
  glazing: 22.4,
  height: 3.8,
  wallThickness: 0.14,
} as const

/** 廊下の真ん中 */
export const CORRIDOR_MIDDLE = (TOWER.core + TOWER.front) / 2
/** 部屋の奥行きの真ん中 */
export const ROOM_MIDDLE = (TOWER.front + TOWER.glazing) / 2
/** 窓ぎわに植物を置く所 */
export const WINDOW_SIDE = TOWER.glazing - 1.1

/** 部屋と部屋を分ける壁の角度 */
export const WALLS = {
  officeEnd: degrees(-135),
  officeStart: degrees(-60),
  meetingStart: degrees(-20),
  middle: degrees(10),
  stageStart: degrees(40),
  stageEnd: degrees(135),
} as const

/** 受付から廊下への出口。左の出口はボックス席、右は部屋の入り口が並ぶ所、手前はラウンジの正面に開ける */
export const OPENINGS = {
  angles: [degrees(-40), degrees(41), Math.PI],
  /** 出口の幅の半分（角度） */
  halfArc: degrees(11.5),
  height: 2.6,
} as const

/** 部屋の入り口。壁との間に、部屋の番号を出す細い壁を挟む */
export const DOOR = {
  width: 1.6,
  height: 2.6,
  /** 部屋を分ける壁から、ドアの真ん中までの角度 */
  fromWall: degrees(6.1),
} as const

/** 発表ステージの壇 */
export const STAGE = {
  /** スクリーンから壇の手前の端まで。ここが、部屋の全員に話せるかどうかの境目 */
  depth: 5.6,
  /** 歩いて上がれる段差は 0.3m までなので、0.2m の段を 2 つにする */
  stepHeight: 0.2,
  stepDepth: 0.45,
} as const

/** 壇の床の高さ */
export const STAGE_FLOOR_Y = STAGE.stepHeight * 2

/** 椅子や小物の差し色。広い面には使わない */
export const ACCENTS = {
  blue: '#2b5fae',
  mustard: '#c28a24',
  teal: '#1f5b57',
  lavender: '#a39bc0',
  rust: '#a8492c',
  sage: '#a9b8a6',
  cream: '#ece4d4',
} as const

export const COLORS = {
  wall: '#e9e7e1',
  /** 受付を囲む壁と、ステージの後ろの壁 */
  charcoal: '#2f3135',
  tile: '#b9b4aa',
  ceiling: '#e6e3dd',
  frame: '#2a2c30',
  aluminium: '#c3c8cc',
  /** 部屋の前のガラスの枠 */
  steel: '#303136',
  /** 受付の天井の金物 */
  brass: '#b9975f',
  /** 柱 */
  column: '#d3cec3',
  chrome: '#dfe3e6',
  concrete: '#8d8c88',
  /** 受付の棚とドア */
  maple: '#caa87e',
  /** 節のある合板。腰の高さまでの壁に使う */
  plywood: '#d0b189',
  walnut: '#6d5645',
  chair: '#4b4f56',
  glass: '#dbe8e8',
  light: '#fffaf0',
  warmLight: '#ffd9a0',
  signText: '#f4f3ef',
} as const

/** 状態を示す光と文字の色 */
export const SIGNALS = {
  free: '#7fd6a4',
  busy: '#e9b04a',
  locked: '#ee6a52',
} as const
