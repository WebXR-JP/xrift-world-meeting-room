import { EquirectangularReflectionMapping, LinearFilter, type Texture } from 'three'
import { createTexture } from './textures/core'
import {
  carpet,
  ceilingTile,
  fabric,
  glare,
  gloss,
  grain,
  halo,
  interior,
  plaster,
  plywood,
  reeded,
  shelfGlow,
  tile,
  wallBaseShade,
  wallShade,
  wallTopShade,
  wood,
} from './textures/patterns'

/** 床や木の質感。tileSize は模様 1 枚分の長さ（メートル） */
export const SURFACES = {
  carpet: { map: createTexture(carpet, true), tileSize: 1 },
  wood: { map: createTexture(wood, true), tileSize: 1.2 },
  grain: { map: createTexture(grain, true), tileSize: 1.2 },
  plywood: { map: createTexture(plywood, true, 512), tileSize: 2.4 },
  tile: { map: createTexture(tile, true, 512), tileSize: 2.4 },
  plaster: { map: createTexture(plaster, true), tileSize: 3 },
  ceiling: { map: createTexture(ceilingTile, true), tileSize: 0.6 },
  fabric: { map: createTexture(fabric, true), tileSize: 0.3 },
  reeded: { map: createTexture(reeded, true, 64), tileSize: 0.1 },
} as const

export const GLARE = { map: createTexture(glare, false), tileSize: 2.8 } as const

/** 面いっぱいに張る模様は、uv ではなく uv1 で位置を決める */
const onPanel = (texture: Texture) => {
  texture.channel = 1
  return texture
}
export const HALO_MAP = onPanel(createTexture(halo, false, 64))
export const SHELF_GLOW_MAP = createTexture(shelfGlow, true, 64)

/**
 * 映り込みの景色。見る位置を変えると光の筋も動く。
 * 粗いと筋が粒に見えるので、ほかの模様より細かくする
 */
const createReflection = (getBrightness: (u: number, v: number) => number) => {
  const texture = createTexture(getBrightness, false, 256)
  texture.mapping = EquirectangularReflectionMapping
  // 縮小版を使うと、一周の継ぎ目に線が出る
  texture.generateMipmaps = false
  texture.minFilter = LinearFilter
  return texture
}
export const INTERIOR_MAP = createReflection(interior)
export const GLOSS_MAP = createReflection(gloss)

export const SHADES = {
  wall: onPanel(createTexture(wallShade, false)),
  // 端が隅ではない壁に使う
  wallPlain: onPanel(createTexture((_, v) => wallBaseShade(v) * wallTopShade(v), false, 64)),
} as const

export type SurfaceName = keyof typeof SURFACES
export type ShadeName = keyof typeof SHADES
