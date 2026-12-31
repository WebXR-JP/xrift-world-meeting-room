import { at, degrees } from '../../polar'
import { createRandom, pick, type Random } from '../../random'
import type { Building } from './city'
import { createPackedTexture } from './packedTexture'
import { type Area, getCorners, placeIn } from './area'
import { BAY, CITY_RADIUS, HORIZON, SUN_DIRECTION } from './constants'
import { AVENUE_HALF, type AvenuePoint } from './districts'

const SIZE = 1536
/** この距離までを細かく描く */
export const DETAIL = 45
const ROAD = '#74797e'
const SEA = '#4f8299'
const PARK = '#6a8651'
const TREE = '#587846'
const SHADOW = '#18223a'
const PAVEMENTS = ['#b3afa6', '#a9a69f', '#bcb8ae', '#a5a7a6'] as const
const CARS = ['#f4f4f2', '#e6e6e4', '#2b2d31', '#8f959c', '#c33b2f', '#2f4d86'] as const

interface Spot {
  x: number
  z: number
}

/**
 * 地面の位置を、画像の上の位置（真ん中が 0、端が 1）にする。
 * 足元は細かく、遠くは粗く描けるよう、真ん中から離れるほど縮める
 */
export const toGroundMap = ({ x, z }: Spot) => {
  const radius = Math.hypot(x, z) || 1
  const reach = Math.log(1 + radius / DETAIL) / Math.log(1 + HORIZON / DETAIL)
  return { x: (x / radius) * reach, z: (z / radius) * reach }
}

/** 辺を細かく分けてから写す。離れるほど縮むので、長い辺は曲がる */
const trace = (path: CanvasRenderingContext2D, corners: readonly Spot[], steps = 4) => {
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length]
    for (let step = 0; step < steps; step++) {
      const ratio = step / steps
      const spot = toGroundMap({
        x: corner.x + (next.x - corner.x) * ratio,
        z: corner.z + (next.z - corner.z) * ratio,
      })
      const x = (spot.x * 0.5 + 0.5) * SIZE
      const y = (spot.z * 0.5 + 0.5) * SIZE
      if (index === 0 && step === 0) path.moveTo(x, y)
      else path.lineTo(x, y)
    }
  })
  path.closePath()
}

const fill = (
  ctx: CanvasRenderingContext2D,
  corners: readonly Spot[],
  color: string,
  steps?: number,
) => {
  ctx.fillStyle = color
  ctx.beginPath()
  trace(ctx, corners, steps)
  ctx.fill()
}

/** 街の外の地面。建物が細かく並んだように見える、まだらにする */
const drawDistance = (ctx: CanvasRenderingContext2D, random: Random) => {
  const colors = ['#b9b5ac', '#a4a5a3', '#c6c2b9', '#8d9688', '#94989b', '#7f8f73'] as const
  for (let i = 0; i < 5200; i++) {
    const distance = CITY_RADIUS * 0.94 * 13 ** random()
    const [x, , z] = at(distance, random() * Math.PI * 2)
    const size = 26 * (distance / CITY_RADIUS) ** 0.85
    const yaw = random() * Math.PI
    const area = { x, z, yaw, width: size * (1 + random() * 2), depth: size * (0.6 + random()) }
    fill(ctx, getCorners(area), pick(random, colors), 1)
  }
}

const drawSea = (ctx: CanvasRenderingContext2D) => {
  const angles = Array.from({ length: 60 }, (_, i) => BAY.from + ((BAY.to - BAY.from) * i) / 59)
  // 埋立地の、角ばった岸
  const shore = angles.map((angle, i) => {
    const step = Math.floor(i / 5) % 3
    const edge = Math.min(i, 59 - i) / 6
    const [x, , z] = at(BAY.distance + step * 170 + Math.max(0, 1 - edge) * 900, angle)
    return { x, z }
  })
  const horizon = [...angles].reverse().map((angle) => {
    const [x, , z] = at(HORIZON, angle)
    return { x, z }
  })
  fill(ctx, [...shore, ...horizon], SEA)
  // お台場
  for (const [angle, distance, width, depth] of [
    [211, 3700, 1500, 620],
    [196, 5200, 1700, 500],
    [224, 4300, 900, 520],
  ]) {
    const [x, , z] = at(distance, degrees(angle))
    fill(ctx, getCorners({ x, z, width, depth, yaw: -degrees(angle) }), '#a8aa9f')
  }
}

/** 建物の敷地と、前の道に停まっている車・街路樹 */
const drawLot = (ctx: CanvasRenderingContext2D, lot: Building, random: Random) => {
  fill(ctx, getCorners(lot, 2.4), '#c9c7c0', 2)
  fill(ctx, getCorners(lot, 0.8), pick(random, PAVEMENTS), 2)
  for (let along = -lot.width / 2 + 3; along < lot.width / 2; along += 8) {
    const spot = (offset: number) => placeIn(lot, along, lot.front * (lot.depth / 2 + offset))
    if (random() < 0.35) {
      fill(
        ctx,
        getCorners({ ...spot(4.4), width: 4.6, depth: 2, yaw: lot.yaw }),
        pick(random, CARS),
        1,
      )
    }
    if (random() < 0.4) {
      fill(ctx, getCorners({ ...spot(1.4), width: 3.4, depth: 3.4, yaw: random() }), TREE, 1)
    }
  }
}

/** 大通りの線と街路樹。走る車は traffic が動かす */
const drawAvenue = (ctx: CanvasRenderingContext2D, point: AvenuePoint) => {
  const put = (across: number, width: number, depth: number, color: string) =>
    fill(ctx, getCorners({ ...placeIn(point, across, 0), width, depth, yaw: point.yaw }), color, 1)
  put(0, 0.7, 9.4, '#e8e6dc')
  for (const lane of [-3.6, 3.6]) put(lane, 0.35, 4, '#d5d5d0')
  for (const side of [-1, 1]) {
    put(side * (AVENUE_HALF - 1.2), 2.6, 9.4, '#c3c1b9')
    put(side * (AVENUE_HALF - 1.6), 4.2, 5, TREE)
  }
}

const createCanvas = () => {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  return { canvas, ctx: canvas.getContext('2d') }
}

/** 影の濃さ */
const SHADOW_ALPHA = 0.46

/** 建物の影。重なっても濃くならないよう、別の絵に塗りつぶしてから薄く重ねる */
const drawShadows = (ctx: CanvasRenderingContext2D, buildings: readonly Building[]) => {
  const layer = createCanvas()
  if (!layer.ctx) return
  for (const building of buildings) {
    const length = building.height / SUN_DIRECTION.y
    const move = ({ x, z }: Spot) => ({
      x: x - SUN_DIRECTION.x * length,
      z: z - SUN_DIRECTION.z * length,
    })
    const corners = getCorners(building)
    // 影は、敷地と屋上を太陽の反対側へずらした形を結んだもの。向かい合う 2 つの対角線で足りる
    for (const [from, to] of [
      [corners[0], corners[2]],
      [corners[1], corners[3]],
    ]) {
      fill(layer.ctx, [from, to, move(to), move(from)], SHADOW, 3)
    }
    fill(layer.ctx, corners.map(move), SHADOW, 1)
  }
  ctx.globalAlpha = SHADOW_ALPHA
  ctx.drawImage(layer.canvas, 0, 0)
  ctx.globalAlpha = 1
}

/** 真上から見た街の地面。道・区画・海・建物の影を 1 枚に描く */
export const createGroundTexture = (
  { parks, avenues }: { parks: readonly Area[]; avenues: readonly AvenuePoint[] },
  buildings: readonly Building[],
) => {
  const { canvas, ctx } = createCanvas()
  if (ctx) {
    const random = createRandom(61)
    ctx.fillStyle = ROAD
    ctx.fillRect(0, 0, SIZE, SIZE)
    drawDistance(ctx, random)
    drawSea(ctx)
    for (const park of parks) fill(ctx, getCorners(park, 1), PARK)
    for (const point of avenues) drawAvenue(ctx, point)
    for (const building of buildings) drawLot(ctx, building, random)
    drawShadows(ctx, buildings)
  }
  return createPackedTexture(canvas, 8)
}
