import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Int8BufferAttribute,
  Uint8BufferAttribute,
  Uint16BufferAttribute,
} from 'three'
import { createRandom } from '../../random'
import { FACADES, type Facade, LAMP_SCALE, ROOMS_SIZE } from './facades'

export type Point = [number, number, number]

/** 模様の範囲（左・下・右・上） */
type Range = readonly [number, number, number, number]

export interface Paint {
  color: string
  /** かすみ方。1 でふつう、0 でかすまない */
  haze?: number
  /** 外壁の模様の範囲（左・下・右・上）。省くと無地 */
  uv?: Range
  /** 角ごとの、模様の上の位置（真ん中が 0、端が 1）。地面に使う */
  spots?: readonly { x: number; z: number }[]
  /** 夜に光る色。部屋の図を渡すと、その部屋の明かりの色になる。省くと光らない */
  lamp?: string
  lampLevel?: number
  /** 夜の部屋の図の範囲（左・下・右・上） */
  rooms?: Range
}

export interface Box {
  x: number
  z: number
  /** 底の高さ */
  y: number
  width: number
  depth: number
  height: number
  yaw: number
  wall: string
  roof: string
  facade?: Facade
  haze?: number
  /** 夜に光る色。facade があるときは、窓の明かりの色 */
  lamp?: string
  lampLevel?: number
  /** 上の面の大きさ。1 より小さいと、上へ向かって細くなる */
  taper?: number
}

/** 頂点の値は小さい型で持つ。模様の位置は、この数で割って 0〜1 に収め、描くときに戻す */
export const PACKING = { uv: 16, room: 2 } as const

const PLAIN: Range = [0.875, 0.5, 0.875, 0.5]
/** 柱の間隔。外壁の模様はこの幅で区切れている */
const BAY_WIDTH = 4
const FLOOR_RADIUS = 18

const subtract = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

/** 外壁の模様を、柱と階がちょうど収まるように割り付ける */
const fitFacade = (facade: Facade, width: number, height: number) => {
  const { strip, floorHeight, floors, windows } = FACADES[facade]
  const bays = Math.min(8, Math.max(1, Math.round(width / BAY_WIDTH)))
  const levels = Math.max(1, Math.round(height / floorHeight))
  const left = strip / 4
  return {
    uv: [left, 0, left + bays / 32, levels / floors] satisfies Range,
    columns: bays * windows,
    levels,
  }
}

/** 角ごとの模様の位置を、左下・右下・右上・左上の順に並べる */
const toCorners = ([left, bottom, right, top]: Range) => [
  left,
  bottom,
  right,
  bottom,
  right,
  top,
  left,
  top,
]

/** 街の四角い面を集めて、1 回で描ける形にまとめる */
export const createQuads = () => {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const tints: number[] = []
  const lamps: number[] = []
  const rooms: number[] = []
  const indices: number[] = []
  const colors = new Map<string, Color>()
  const random = createRandom(97)

  const toColor = (value: string) => {
    const known = colors.get(value)
    if (known) return known
    const color = new Color(value)
    colors.set(value, color)
    return color
  }

  /** 外から見て、左下・右下・右上・左上の順に渡す */
  const addQuad = (
    corners: [Point, Point, Point, Point],
    { color, haze = 1, uv = PLAIN, spots, lamp, lampLevel = 1, rooms: range }: Paint,
  ) => {
    const [a, b, c, d] = corners
    // 対角線どうしから向きを出す。角が 2 つ重なった三角形でも求まる
    const [x, y, z] = cross(subtract(c, a), subtract(d, b))
    const length = Math.hypot(x, y, z) || 1
    const { r, g, b: blue } = toColor(color)
    const glow = lamp ? toColor(lamp) : undefined
    const level = Math.min(1, lampLevel) * 255
    const start = positions.length / 3
    for (const corner of corners) {
      positions.push(...corner)
      normals.push(...[x, y, z].map((value) => Math.round((value / length) * 127)), 0)
      // 暗い色の段差が目立たないよう、平方根で持つ
      tints.push(...[r, g, blue].map((value) => Math.round(Math.sqrt(value) * 255)), haze * 255)
      if (glow) lamps.push(glow.r * level, glow.g * level, glow.b * level, range || spots ? 255 : 0)
      else lamps.push(0, 0, 0, 0)
    }
    const places = spots
      ? spots.flatMap(({ x, z }) => [x * 0.5 + 0.5, 0.5 - z * 0.5])
      : toCorners(uv)
    uvs.push(...places.map((value) => Math.round((value / PACKING.uv) * 65535)))
    rooms.push(
      ...(range ? toCorners(range) : places).map((value) =>
        Math.round((value / PACKING.room) * 65535),
      ),
    )
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }

  /** 外壁 1 面の塗り方。夜の部屋の図は、面ごとに違う場所から切り取る */
  const paintWall = (box: Box, length: number): Paint => {
    const { wall, haze, facade, lamp, lampLevel = 1, height } = box
    if (!facade) return { color: wall, haze, lamp, lampLevel }
    const { uv, columns, levels } = fitFacade(facade, length, height)
    const half = ROOMS_SIZE / 2
    const column = (facade === 'homes' ? 0 : half) + Math.floor(random() * (half - columns))
    const row = Math.floor(random() * ROOMS_SIZE)
    return {
      color: wall,
      haze,
      uv,
      lamp: lamp ?? '#ffffff',
      lampLevel: (lampLevel * FACADES[facade].lamp) / LAMP_SCALE,
      rooms: [
        column / ROOMS_SIZE,
        row / ROOMS_SIZE,
        (column + columns) / ROOMS_SIZE,
        (row + levels) / ROOMS_SIZE,
      ],
    }
  }

  /** 建物。真ん中の窓からは見えない、裏側の面は作らない */
  const addBox = (box: Box) => {
    const {
      x,
      y,
      z,
      width,
      depth,
      height,
      yaw,
      roof,
      facade,
      haze,
      lamp,
      lampLevel,
      taper = 1,
    } = box
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const corner = (side: number, front: number, isTop: boolean): Point => {
      const scale = isTop ? taper : 1
      const across = (side * width * scale) / 2
      const along = (front * depth * scale) / 2
      return [
        x + cos * across + sin * along,
        isTop ? y + height : y,
        z - sin * across + cos * along,
      ]
    }
    const sides: [number, number, number, number, number][] = [
      [1, 1, 1, -1, depth],
      [-1, -1, -1, 1, depth],
      [-1, 1, 1, 1, width],
      [1, -1, -1, -1, width],
    ]
    for (const [leftSide, leftFront, rightSide, rightFront, length] of sides) {
      const left = corner(leftSide, leftFront, false)
      const right = corner(rightSide, rightFront, false)
      // 面の外向きが、窓のある真ん中を向いているか。窓ぎわを歩いても欠けないよう、フロアの広さだけ余裕を見る
      const outward = (left[2] - right[2]) * left[0] + (right[0] - left[0]) * left[2]
      if (outward > FLOOR_RADIUS * length) continue
      addQuad(
        [left, right, corner(rightSide, rightFront, true), corner(leftSide, leftFront, true)],
        paintWall(box, length),
      )
    }
    if (y + height > 0) return
    addQuad([corner(-1, 1, true), corner(1, 1, true), corner(1, -1, true), corner(-1, -1, true)], {
      color: roof,
      haze,
      // 窓の明かりは、屋上には付けない
      lamp: facade ? undefined : lamp,
      lampLevel,
    })
  }

  /** 2 つの点を結ぶ、四角い棒 */
  const addBeam = (from: Point, to: Point, size: number, paint: Paint) => {
    const [dx, dy, dz] = subtract(to, from)
    const flat = Math.hypot(dx, dz)
    // 棒に直角な 2 つの向き
    const side: Point = flat < 0.001 ? [1, 0, 0] : [-dz / flat, 0, dx / flat]
    const raw = cross(side, [dx, dy, dz])
    const rawLength = Math.hypot(...raw)
    const up: Point = [raw[0] / rawLength, raw[1] / rawLength, raw[2] / rawLength]
    const move = ([x, y, z]: Point, s: number, u: number): Point => [
      x + ((side[0] * s + up[0] * u) * size) / 2,
      y + ((side[1] * s + up[1] * u) * size) / 2,
      z + ((side[2] * s + up[2] * u) * size) / 2,
    ]
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    ring.forEach(([s, u], index) => {
      const [nextS, nextU] = ring[(index + 1) % 4]
      addQuad(
        [move(from, nextS, nextU), move(from, s, u), move(to, s, u), move(to, nextS, nextU)],
        paint,
      )
    })
  }

  const build = () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new Int8BufferAttribute(normals, 4, true))
    geometry.setAttribute('uv', new Uint16BufferAttribute(uvs, 2, true))
    geometry.setAttribute('tint', new Uint8BufferAttribute(tints, 4, true))
    geometry.setAttribute('lamp', new Uint8BufferAttribute(lamps, 4, true))
    geometry.setAttribute('room', new Uint16BufferAttribute(rooms, 2, true))
    geometry.setIndex(indices)
    return geometry
  }

  return { addQuad, addBox, addBeam, build }
}

export type Quads = ReturnType<typeof createQuads>
