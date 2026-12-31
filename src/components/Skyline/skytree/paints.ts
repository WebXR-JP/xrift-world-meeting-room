import type { Paint } from '../quads'

/** かすみ方。遠くに見えて、空には溶けない濃さ */
const HAZE = 0.78

/** 夜の鉄骨を照らす電球色と、内側の筒を照らす青 */
export const WARM = '#ffd693'
export const BLUE = '#0f62ff'

export const withGlow = (paint: Paint, lamp: string, lampLevel: number): Paint => ({
  ...paint,
  lamp,
  lampLevel,
})

/** 青みがかった白（スカイツリーホワイト）。裏側の鉄骨は少し沈めて、奥行きを出す */
export const STEEL: Paint = { color: '#e3eaef', haze: HAZE }
export const STEEL_BEHIND: Paint = { color: '#9fafbc', haze: HAZE }
/** 編み目の奥に見える、エレベーターの筒 */
export const SHAFT: Paint = { color: '#74879a', haze: HAZE }
/** 展望台の、銀色の外板 */
export const METAL = withGlow({ color: '#8b9dab', haze: HAZE }, '#5a6c86', 0.1)
export const RIM = withGlow({ color: '#b3c1cb', haze: HAZE }, '#5a6c86', 0.14)
export const GLASS = withGlow({ color: '#2f414f', haze: HAZE }, '#ffcf8f', 0.1)
/** 展望台をひと回りする光の線 */
export const BLUE_LINE = withGlow(GLASS, '#3d6bff', 1)
export const WHITE_LINE = withGlow(RIM, '#dfe8ff', 1)
