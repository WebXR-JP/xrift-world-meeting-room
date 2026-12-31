import { LinearFilter, LinearMipmapLinearFilter, RGFormat, WebGLRenderTarget } from 'three'

/** 床と天井の明るさの図の入れ物。中身は、部屋に入ったときに 1 回だけ描く（bake.ts） */
const createTarget = (size: number) => {
  const target = new WebGLRenderTarget(size, size, {
    format: RGFormat,
    magFilter: LinearFilter,
    minFilter: LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy: 4,
    depthBuffer: false,
  })
  // 模様とは別に、フロア全体に 1 枚を張る
  target.texture.channel = 1
  return target
}

export const FLOOR_LIGHT = createTarget(1024)
export const CEILING_LIGHT = createTarget(512)
