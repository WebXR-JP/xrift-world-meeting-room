import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'

/**
 * 床や木の質感と、部屋の隅の陰を作る道具。画像は使わず、明るさだけの模様を計算で作る。
 * 模様は白黒で、色は素材の color を掛けて付けるので、色違いの部屋でも同じ模様を使い回せる
 */
const SIZE = 256

export const clamp = (value: number) => Math.max(0, Math.min(1, value))
export const smoothstep = (edge: number, value: number) => {
  const t = clamp(value / edge)
  return t * t * (3 - 2 * t)
}

/** だれが見ても同じ模様になるよう、乱数は種から作る */
export const random = (x: number, y: number, seed: number) => {
  const h = Math.imul(x * 374761393 + y * 668265263 + seed * 2147483647, 1274126177)
  return (((h ^ (h >>> 13)) >>> 0) % 10000) / 10000
}

/** 端と端がつながる、なめらかなムラ。周期は整数にする */
export const noise = (u: number, v: number, periodU: number, periodV: number, seed: number) => {
  const x = u * periodU
  const y = v * periodV
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const tx = smoothstep(1, x - x0)
  const ty = smoothstep(1, y - y0)
  const at = (dx: number, dy: number) => random((x0 + dx) % periodU, (y0 + dy) % periodV, seed)
  const top = at(0, 0) * (1 - tx) + at(1, 0) * tx
  const bottom = at(0, 1) * (1 - tx) + at(1, 1) * tx
  return top * (1 - ty) + bottom * ty
}

/** 遠くの面が細かくちらつかないよう、縮小版も作る */
const createTiledTexture = (data: Uint8Array, width: number, height: number, isColor: boolean) => {
  const texture = new DataTexture(data, width, height)
  texture.colorSpace = isColor ? SRGBColorSpace : NoColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/** 色の付いた模様。赤・緑・青と、透明度の代わりに好きな値を 1 つ持たせられる */
export const createColorTexture = (
  getTexel: (u: number, v: number) => readonly number[],
  width: number,
  height: number,
) => {
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const texel = getTexel((x + 0.5) / width, (y + 0.5) / height)
      data.set(
        texel.map((value) => Math.round(clamp(value) * 255)),
        (y * width + x) * 4,
      )
    }
  }
  return createTiledTexture(data, width, height, true)
}

export const createTexture = (
  getBrightness: (u: number, v: number) => number,
  isColor: boolean,
  size = SIZE,
) => {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const value = Math.round(clamp(getBrightness((x + 0.5) / size, (y + 0.5) / size)) * 255)
      const at = (y * size + x) * 4
      data[at] = value
      data[at + 1] = value
      data[at + 2] = value
      data[at + 3] = 255
    }
  }
  return createTiledTexture(data, size, size, isColor)
}
