import {
  BoxGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  RGBAFormat,
} from 'three'
import { createRandom, pick, type Random } from '../../../random'
import type { AvenuePoint } from '../districts'
import { createHighwayRoutes } from '../highway'
import { createAvenueRoutes, type Route } from './routes'

/** 道筋の点を入れる図の、横の画素の数 */
export const ROAD_WIDTH = 1024

/** 横幅・高さ・長さ */
const SIZES = {
  car: [1.9, 1.5, 4.6],
  truck: [2.3, 3.1, 8.2],
  bus: [2.5, 3.1, 10.8],
} as const
const COLORS = {
  car: ['#f4f4f2', '#f4f4f2', '#e2e2df', '#2b2d31', '#26304a', '#8f959c', '#c33b2f', '#2f4d86'],
  truck: ['#f0f0ec', '#e4e6e6', '#9fb6c4'],
  bus: ['#e8e4d2', '#4f8f6a'],
} as const

/** 道の種類ごとの走り方。lanes は、道の真ん中から車線の真ん中まで（左側通行の、進む向きの左） */
interface Road {
  lanes: readonly { offset: number; speed: number }[]
  /** 前の車との間隔の平均 */
  gap: number
}
const AVENUE: Road = {
  lanes: [
    { offset: 2, speed: 13.5 },
    { offset: 5.4, speed: 11 },
  ],
  gap: 34,
}
const HIGHWAY: Road = {
  lanes: [
    { offset: 2.8, speed: 23 },
    { offset: 6.2, speed: 19.5 },
  ],
  gap: 27,
}

const pickKind = (random: Random): keyof typeof SIZES => {
  const value = random()
  if (value < 0.86) return 'car'
  return value < 0.96 ? 'truck' : 'bus'
}

/** 走る車を集めて、1 回で描ける形にまとめる。動きはシェーダーが道筋の図と時刻から決める */
export const createTraffic = (avenues: readonly (readonly AvenuePoint[])[]) => {
  const random = createRandom(71)
  const spots: number[] = []
  const roads: number[] = []
  const drives: number[] = []
  const sizes: number[] = []
  const tints: number[] = []
  const tone = new Color()

  const addRoute = ({ points, step, isLoop }: Route, { lanes, gap }: Road) => {
    const start = spots.length / 4
    for (const { x, y, z } of points) spots.push(x, y, z, 0)
    const length = step * (isLoop ? points.length : points.length - 1)
    for (const { offset, speed } of lanes) {
      const count = Math.floor(length / gap)
      for (let index = 0; index < count; index++) {
        const kind = pickKind(random)
        // 同じ車線の車は同じ速さで走るので、はじめに離しておけば重ならない
        const place = (index + 0.5 + (random() - 0.5) * 0.55) / count
        roads.push(start, points.length, step, isLoop ? 1 : 0)
        drives.push(offset, speed, place * length)
        sizes.push(...SIZES[kind])
        tone.set(pick(random, COLORS[kind]))
        tints.push(tone.r * 255, tone.g * 255, tone.b * 255, kind === 'car' ? 0 : 255)
      }
    }
  }
  for (const route of createAvenueRoutes(avenues, random)) addRoute(route, AVENUE)
  for (const route of createHighwayRoutes()) addRoute(route, HIGHWAY)

  const height = Math.ceil(spots.length / 4 / ROAD_WIDTH)
  const texels = new Float32Array(ROAD_WIDTH * height * 4)
  texels.set(spots)
  const map = new DataTexture(texels, ROAD_WIDTH, height, RGBAFormat, FloatType)
  map.needsUpdate = true

  const attributes = {
    road: new InstancedBufferAttribute(new Float32Array(roads), 4),
    drive: new InstancedBufferAttribute(new Float32Array(drives), 3),
    size: new InstancedBufferAttribute(new Float32Array(sizes), 3),
    tint: new InstancedBufferAttribute(new Uint8Array(tints), 4, true),
  }
  const createInstances = () => {
    const geometry = new InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(attributes)) {
      geometry.setAttribute(name, attribute)
    }
    return geometry
  }

  // 底の面は見えないので描かない
  const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const bodies = createInstances()
  bodies.setAttribute('position', box.getAttribute('position'))
  bodies.setAttribute('normal', box.getAttribute('normal'))
  const index = Array.from(box.getIndex()?.array ?? [])
  bodies.setIndex(index.filter((_, place) => Math.floor(place / 6) !== 3))

  const lamps = createInstances()
  const corners = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]
  lamps.setAttribute('position', new Float32BufferAttribute(corners, 3))
  lamps.setIndex([0, 1, 2, 0, 2, 3])

  return { map, bodies, lamps }
}
