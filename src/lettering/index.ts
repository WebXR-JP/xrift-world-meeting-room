import { ShapeGeometry } from 'three'
import { Font } from 'three/addons/loaders/FontLoader.js'
import glyphs from './glyphs.json'

/**
 * 案内の文字。書体は Helvetiker（three に付いてくるもの。LICENSE-Helvetiker.txt）から、
 * 使う字だけを抜き出して入れてある。平らな形にするので、壁に貼ったカッティング文字のように見える
 */
const FONTS = { regular: new Font(glyphs.regular), bold: new Font(glyphs.bold) }

/** 大文字の高さは、書体の大きさの 0.72 倍 */
const CAP_RATIO = 0.72

export type LetteringWeight = keyof typeof FONTS
export type LetteringAlign = 'left' | 'center' | 'right'

const SHIFT: Record<LetteringAlign, number> = { left: 0, center: 0.5, right: 1 }

/** 原点は、文字の下の線の、そろえる側の端。+z を向く */
export const createLettering = (
  text: string,
  capHeight: number,
  weight: LetteringWeight = 'regular',
  align: LetteringAlign = 'left',
) => {
  const shapes = FONTS[weight].generateShapes(text, capHeight / CAP_RATIO)
  const geometry = new ShapeGeometry(shapes, 5)
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox ?? { min: { x: 0 }, max: { x: 0 } }
  return geometry.translate(-min.x - (max.x - min.x) * SHIFT[align], 0, 0)
}
