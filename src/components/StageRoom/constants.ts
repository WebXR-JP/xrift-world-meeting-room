/** 壇の後ろの壁に付けるもの */
const WIDTH = 5

export const SCREEN = {
  y: 2.2,
  width: WIDTH,
  height: (WIDTH * 9) / 16,
  /** 後ろの壁から画面までのすき間。縦格子より十分に手前へ出す */
  wallGap: 0.2,
  /** 枠の太さ */
  bar: 0.035,
} as const

/** 客席の列の間。後ろへ通れる広さにする */
const ROW_PITCH = 1.4
/** 椅子の背から、次の段の端まで */
const BEHIND_ROW = 0.7
const SEAT_PITCH = 0.75

/**
 * 客席。前の人の頭ごしに壇が見えるよう、1 列ごとに床を上げ、椅子を半分ずつずらす。
 * 物に触れられるのは 7m までなので、最前列でもスクリーンから 7m より離し、
 * 座ったままクリックして画面共有を始めたり止めたりしないようにする
 */
export const ROWS = Array.from({ length: 4 }, (_, index) => ({
  z: 9.2 + index * ROW_PITCH,
  /** 列の真ん中 */
  x: -0.55 + (index * SEAT_PITCH) / 2,
  y: index * 0.25,
}))

/** 真ん中の通路の幅 */
const AISLE = 1.25
/** 列の真ん中から見た、椅子の位置。通路をはさんで 4 脚ずつ */
export const SEATS_X = [-1, 1].flatMap((side) =>
  [0, 1, 2, 3].map((index) => side * (AISLE / 2 + (index + 0.5) * SEAT_PITCH)),
)

/** 客席の段。前の段の上に、次の段を重ねる。後ろの入り口からも 1 段ずつ上がれるよう、奥を少しずつ短くする */
export const TIERS = ROWS.slice(1).map(({ z, y }, index) => ({
  from: z - ROW_PITCH + BEHIND_ROW,
  to: 14.95 - index * 0.45,
  bottom: ROWS[index].y,
  top: y,
}))
