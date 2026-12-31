import { at } from '../../polar'
import { createRandom, pick, type Random } from '../../random'
import { placeIn } from './area'
import type { Building } from './city'
import { BAY, CITY_RADIUS, HORIZON, MOON, TOKYO_TOWER } from './constants'
import type { AvenuePoint } from './districts'
import { DETAIL, toGroundMap } from './groundMap'
import { createPackedTexture } from './packedTexture'

/** ぼんやりした明かりなので、昼の地面より粗くてよい */
const SIZE = 1024
const TONES = {
  street: '255, 160, 74',
  white: '255, 214, 160',
  tower: '255, 120, 40',
  moon: '190, 206, 255',
} as const
type Tone = keyof typeof TONES

const createCanvas = (size: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return { canvas, ctx: canvas.getContext('2d') }
}

/** 真ん中が明るい、丸い光。1 つ描いておいて、大きさを変えて何度も押す */
const createStamp = (tone: Tone) => {
  const { canvas, ctx } = createCanvas(64)
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, `rgba(${TONES[tone]}, 1)`)
    gradient.addColorStop(0.35, `rgba(${TONES[tone]}, 0.42)`)
    gradient.addColorStop(1, `rgba(${TONES[tone]}, 0)`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 64)
  }
  return canvas
}

/** 地面の 1 メートルが、図の上で何画素になるか */
const getScale = ({ x, z }: { x: number; z: number }) =>
  SIZE / 2 / Math.log(1 + HORIZON / DETAIL) / (Math.hypot(x, z) + DETAIL)

type Glow = (spot: { x: number; z: number }, radius: number, tone: Tone, level: number) => void

const drawDistance = (glow: Glow, random: Random) => {
  for (let i = 0; i < 2600; i++) {
    const distance = CITY_RADIUS * 0.95 * 11 ** random()
    const angle = random() * Math.PI * 2
    if (angle > BAY.from - 0.04 && angle < BAY.to + 0.04 && distance > BAY.distance - 120) continue
    const [x, , z] = at(distance, angle)
    const radius = distance * (0.012 + random() * 0.03)
    glow({ x, z }, radius, pick(random, ['street', 'white']), 0.12 + random() * 0.34)
  }
}

/** 月の真下の海に伸びる、細かい波の照り返し */
const drawMoonlight = (glow: Glow, random: Random) => {
  for (let i = 0; i < 900; i++) {
    const distance = BAY.distance * 1.12 * 6 ** random()
    const spread = (random() + random() + random() - 1.5) * 0.05
    const [x, , z] = at(distance, MOON.angle + spread)
    glow({ x, z }, distance * 0.013, 'moon', 0.3 + random() * 0.6)
  }
}

/** 夜の地面の明かり。道に落ちる街灯の光を、昼の地面と同じ並びの図に描く */
export const createGroundLightTexture = (
  { avenues }: { avenues: readonly AvenuePoint[] },
  buildings: readonly Building[],
) => {
  const { canvas, ctx } = createCanvas(SIZE)
  if (ctx) {
    const random = createRandom(151)
    const stamps = {
      street: createStamp('street'),
      white: createStamp('white'),
      tower: createStamp('tower'),
      moon: createStamp('moon'),
    }
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.globalCompositeOperation = 'lighter'
    const glow: Glow = (spot, radius, tone, level) => {
      const { x, z } = toGroundMap(spot)
      const size = Math.max(1.5, radius * getScale(spot) * 2)
      ctx.globalAlpha = level
      ctx.drawImage(
        stamps[tone],
        (x * 0.5 + 0.5) * SIZE - size / 2,
        (z * 0.5 + 0.5) * SIZE - size / 2,
        size,
        size,
      )
    }
    drawDistance(glow, random)
    drawMoonlight(glow, random)
    for (const point of avenues) glow(point, 17, 'street', 0.36)
    for (const building of buildings) {
      const spot = placeIn(building, 0, building.front * (building.depth / 2 + 3))
      const isHome = building.kind === 'homes'
      glow(spot, isHome ? 13 : 20, isHome ? 'white' : 'street', 0.2 + random() * 0.34)
    }
    const [x, , z] = at(TOKYO_TOWER.distance, TOKYO_TOWER.angle)
    glow({ x, z }, 130, 'tower', 0.9)
  }
  return createPackedTexture(canvas, 4)
}
