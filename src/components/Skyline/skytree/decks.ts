import { MathUtils } from 'three'
import type { Paint, Quads } from '../quads'
import { BLUE_LINE, GLASS, METAL, RIM, WARM, WHITE_LINE, withGlow } from './paints'
import { addBands, addStrut, type Band, FACING, placeAround } from './shape'

/** すり鉢形の天望デッキ。暗い窓の帯を 3 本はさむ */
export const addDeck = (quads: Quads) => {
  const radius = (y: number) => MathUtils.mapLinear(y, 336, 370, 16.4, 28.6)
  const cone = (from: number, to: number, paint: Paint): Band => [
    from,
    radius(from),
    to,
    radius(to),
    paint,
  ]
  addBands(quads, [
    cone(336, 339.5, withGlow(RIM, WARM, 0.9)),
    cone(339.5, 342.5, GLASS),
    cone(342.5, 344.5, METAL),
    cone(344.5, 347.5, GLASS),
    cone(347.5, 350, METAL),
    cone(350, 353.4, GLASS),
    cone(353.4, 355.4, BLUE_LINE),
    cone(355.4, 370, METAL),
    [370, 29.2, 372, 29.3, WHITE_LINE],
    [372, 29.3, 376, 29.3, RIM],
    // 屋上の機械室
    [374, 15.8, 388, 15.4, RIM],
  ])
}

/** 天望回廊。ガラスの通路が外側をひと回りする */
export const addGallery = (quads: Quads) =>
  addBands(quads, [
    [441, 12.6, 447, 17.6, withGlow(METAL, WARM, 0.7)],
    [447, 18.4, 448.6, 18.8, BLUE_LINE],
    [448.6, 18.8, 452.6, 18.8, GLASS],
    [452.6, 18.4, 457, 17.4, METAL],
    [457, 18.1, 458.6, 18.3, WHITE_LINE],
    [458.6, 18.3, 461, 18.3, RIM],
    [460, 14.2, 466, 13.8, RIM],
  ])

/** 展望台の間の両脇に並ぶ、放送用のアンテナ */
export const addAntennas = (quads: Quads) => {
  for (let row = 0; row < 5; row++) {
    const y = 407 + row * 5.6
    for (const turn of [-1.55, -1.25, -0.95, 0.95, 1.25, 1.55]) {
      const angle = FACING + turn
      addStrut(quads, placeAround(12.4, angle, y), placeAround(17.2, angle, y), 2.8, RIM)
    }
  }
}
