import { CanvasTexture, RGBFormat } from 'three'

/**
 * 1 画素 2 バイトの図。大きな地面の図のメモリを半分にする。
 * この型は色の変換（sRGB）を描画の側に任せられないので、素材の中で戻す
 */
export const createPackedTexture = (canvas: HTMLCanvasElement, anisotropy: number) => {
  const texture = new CanvasTexture(canvas)
  texture.format = RGBFormat
  texture.internalFormat = 'RGB565'
  texture.anisotropy = anisotropy
  return texture
}
