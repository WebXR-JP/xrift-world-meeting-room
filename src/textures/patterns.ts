import { noise, random, smoothstep } from './core'

/** 50cm 角のタイルカーペット。1 枚ごとに毛の向きを 90 度変えて敷く */
export const carpet = (u: number, v: number) => {
  const isTurned = (Math.floor(u * 2) + Math.floor(v * 2)) % 2 === 1
  const fiber = isTurned ? noise(u, v, 24, 128, 1) : noise(u, v, 128, 24, 1)
  const seam = Math.min((u * 2) % 1, (v * 2) % 1) < 0.01 ? 0.045 : 0
  const loop = random(Math.floor(u * 256), Math.floor(v * 256), 5) - 0.5
  return (isTurned ? 0.905 : 0.93) + (fiber - 0.5) * 0.12 + loop * 0.08 - seam
}

const PLANKS = 8
/** 板張り。板は u 方向に長く、1 枚ごとに濃さと継ぎ目の位置を変える */
export const wood = (u: number, v: number) => {
  const plank = Math.floor(v * PLANKS)
  const tone = 0.84 + random(plank, 0, 2) * 0.12
  const grain = noise(u, v, 3, 96, 3) * 0.6 + noise(u, v, 8, 128, 4) * 0.4
  const isSeam = (v * PLANKS) % 1 < 0.04 || Math.abs(u - random(plank, 1, 2)) < 0.003
  return tone + (grain - 0.5) * 0.2 - (isSeam ? 0.22 : 0)
}

/** 家具に使う、継ぎ目のない木目 */
export const grain = (u: number, v: number) => {
  const wave = v + (noise(u, v, 2, 3, 80) - 0.5) * 0.05
  const rings = Math.sin(wave * Math.PI * 2 * 22) * 0.5 + 0.5
  const fiber = noise(u, v, 6, 200, 81) - 0.5
  return 0.93 - rings ** 2 * 0.05 + fiber * 0.09 + (noise(u, v, 2, 12, 82) - 0.5) * 0.08
}

/** 合板の節。u・v は模様 1 枚の中での位置 */
const KNOTS = [
  { u: 0.19, v: 0.68, radius: 0.012 },
  { u: 0.81, v: 0.27, radius: 0.01 },
]
const SHEETS = 2
/** 節のある合板。木目は v 方向に流れ、節のまわりではよける。板は 1 枚ごとに濃さを変える */
export const plywood = (u: number, v: number) => {
  const sheet = Math.floor(u * SHEETS)
  let shift = (noise(u, v, 4, 2, 20) - 0.5) * 0.16 + (noise(u, v, 8, 5, 21) - 0.5) * 0.03
  let knot = 0
  for (const { u: knotU, v: knotV, radius } of KNOTS) {
    const du = u - knotU
    const distance = Math.hypot(du, (v - knotV) * 0.6)
    shift += Math.sign(du) * radius * 1.6 * Math.exp(-((distance / (radius * 3.2)) ** 2))
    knot = Math.max(knot, 1 - smoothstep(radius, distance))
  }
  const rings = Math.sin((u + shift) * Math.PI * 2 * 52) * 0.5 + 0.5
  const fiber = noise(u, v, 256, 8, 22) - 0.5
  const isSeam = Math.min((u * SHEETS) % 1, 1 - ((u * SHEETS) % 1)) < 0.003 || v < 0.0025
  const tone = 0.93 + random(sheet, 0, 23) * 0.05
  return tone - rings ** 3 * 0.05 + fiber * 0.05 - knot * 0.18 - (isSeam ? 0.24 : 0)
}

/** 60cm × 120cm の大きな石のタイル。1 枚ごとに濃さを少し変え、目地は細くする */
export const tile = (u: number, v: number) => {
  const row = Math.floor(v * 4)
  const tileU = (u * 2 + (row % 2) * 0.5) % 1
  const tileV = (v * 4) % 1
  const tone = 0.9 + random(Math.floor(u * 2 + (row % 2) * 0.5) % 2, row, 30) * 0.07
  const cloud = noise(u, v, 5, 5, 31) * 0.6 + noise(u, v, 19, 19, 32) * 0.4 - 0.5
  const speck = (random(Math.floor(u * 512), Math.floor(v * 512), 33) - 0.5) * 0.05
  const isGrout = Math.min(tileU, 1 - tileU) < 0.0022 || Math.min(tileV, 1 - tileV) < 0.0044
  return tone + cloud * 0.12 + speck - (isGrout ? 0.16 : 0)
}

/** 左官で仕上げた壁。こてのムラをうっすら残す */
export const plaster = (u: number, v: number) => {
  const cloud =
    noise(u, v, 3, 3, 50) * 0.5 + noise(u, v, 9, 7, 51) * 0.3 + noise(u, v, 26, 22, 52) * 0.2
  const grain = random(Math.floor(u * 256), Math.floor(v * 256), 53) - 0.5
  return 0.9 + (cloud - 0.5) * 0.13 + grain * 0.05
}

/** 織った布。ループの粒と、糸の目を重ねる。椅子やソファに使う */
export const fabric = (u: number, v: number) => {
  const thread = Math.sin(u * Math.PI * 2 * 48) * Math.sin(v * Math.PI * 2 * 48)
  const loops = noise(u, v, 40, 40, 60) - 0.5
  return 0.9 + thread * 0.05 + loops * 0.13 + (noise(u, v, 9, 9, 61) - 0.5) * 0.05
}

/** 天井の板。継ぎ目は、近くで見て分かるくらいに細くする */
export const ceilingTile = (u: number, v: number) => {
  const edge = Math.min(u, 1 - u, v, 1 - v)
  const seam = edge < 0.006 ? 0.13 : 0
  return 0.97 - seam + (noise(u, v, 96, 96, 10) - 0.5) * 0.035
}

/** ガラスに斜めに映り込む光の筋。明るい所ほど濃く描く */
export const glare = (u: number, v: number) => {
  const across = (u + v * 0.6) % 1
  const streak = (from: number, to: number) =>
    smoothstep(0.05, across - from) * smoothstep(0.05, to - across)
  return 0.3 + streak(0.1, 0.36) * 0.34 + streak(0.44, 0.52) * 0.3
}

/** モールガラスの縦の溝。明るい所ほど濃く描く */
export const reeded = (u: number) => {
  const across = (u * 4) % 1
  const bulge = Math.sin(across * Math.PI) ** 0.7
  return 0.76 + bulge * 0.18 + smoothstep(0.16, 0.16 - Math.abs(across - 0.32)) * 0.06
}

export const wallBaseShade = (v: number) => 0.6 + 0.4 * smoothstep(0.3, v)
/** 天井ぎわの照明が、壁を上から撫でるように照らす */
export const wallTopShade = (v: number) => 0.68 + 0.32 * Math.exp((v - 1) / 0.32)
/** 壁の陰。床ぎわと隅を暗く、天井ぎわを明るくする */
export const wallShade = (u: number, v: number) =>
  wallBaseShade(v) * wallTopShade(v) * (0.78 + 0.22 * smoothstep(0.07, Math.min(u, 1 - u)))

/** 棚の奥。上の板の裏に仕込んだ照明が、下へ向かって薄れる */
export const shelfGlow = (u: number, v: number) => {
  const side = 0.72 + 0.28 * smoothstep(0.2, Math.min(u, 1 - u))
  return (0.2 + 0.8 * v ** 2.2) * side
}

/** 部品のまわりの、にじむ光や影 */
export const halo = (u: number, v: number) => {
  const distance = Math.hypot(u - 0.5, v - 0.5) * 2
  return smoothstep(1, 1 - distance) ** 1.5
}

/**
 * 金属・ガラス・つやのある床に映す、部屋の中の景色。本物の景色を映すわけではないので、描く回数は増えない。
 * 下から順に、床・窓の外の明るさ・天井の照明
 */
export const interior = (u: number, v: number) => {
  const elevation = (v - 0.5) * 180
  if (elevation < -9) return 0.12 + 0.16 * smoothstep(50, elevation + 60)
  if (elevation < 17) {
    const pane = (u * 36) % 1
    const isMullion = pane < 0.07
    // 窓は 3 か所。間は壁
    const opening = smoothstep(0.12, Math.sin(u * Math.PI * 6) + 0.35)
    const skyline = elevation < 0 ? 0.55 + random(Math.floor(u * 120), 0, 70) * 0.2 : 1
    return 0.24 + opening * (isMullion ? 0.02 : 0.74 * skyline)
  }
  const isLight =
    (Math.abs(elevation - 28) < 1.6 || Math.abs(elevation - 46) < 2.6 || elevation > 74) &&
    (u * 18) % 1 > 0.18
  return isLight ? 1 : 0.34
}

/**
 * 廊下から見たマジックミラーに映る明るさ。床と天井がぼんやり返るだけにする。
 * 曲がった面に映るので、筋や柄を入れると大きくうねって見える
 */
export const gloss = (_: number, v: number) => {
  const elevation = (v - 0.5) * 180
  return 0.16 + 0.44 * smoothstep(38, -elevation) + 0.6 * smoothstep(42, elevation)
}
