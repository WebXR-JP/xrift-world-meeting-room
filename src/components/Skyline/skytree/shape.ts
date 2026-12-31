import { MathUtils } from 'three'
import { at } from '../../../polar'
import { GROUND_Y, SKYTREE } from '../constants'
import type { Paint, Point, Quads } from '../quads'

const [CENTER_X, , CENTER_Z] = at(SKYTREE.distance, SKYTREE.angle)
/** 塔から部屋を見る向き */
export const FACING = SKYTREE.angle + Math.PI
/** 部屋から見て右の向き */
const RIGHT = at(1, FACING - Math.PI / 2)
/** 足元の三角形の向き。角を少しずらすと、左右の反り方が変わって見える */
const TURN = FACING + 0.12
const THIRD = (Math.PI * 2) / 3

/** 高さと、中心からの広がり */
export type Profile = readonly (readonly [number, number])[]

export const getRadius = (profile: Profile, y: number) => {
  const index = profile.findIndex(([top]) => top >= y)
  if (index <= 0) return profile[index === 0 ? 0 : profile.length - 1][1]
  const [fromY, from] = profile[index - 1]
  const [toY, to] = profile[index]
  return toY === fromY ? to : MathUtils.mapLinear(y, fromY, toY, from, to)
}

/** 丸みの度合い。地面では三角形で、高さ 320m で円になる */
const getRoundness = (y: number) => MathUtils.clamp(y / 320, 0, 1)

/** 塔の表面の点。side は三角形の辺をたどる位置で、整数が角にあたる */
export const placeOnBody = (radius: number, side: number, y: number): Point => {
  const roundness = getRoundness(y)
  const corner = Math.floor(side)
  const across = (side - corner) * 2 - 1
  const straight = Math.atan(Math.sqrt(3) * across)
  const angle = MathUtils.lerp(straight, (across * Math.PI) / 3, roundness)
  const edge = 1 / Math.sqrt(3) / Math.cos(angle)
  const [x, , z] = at(
    radius * MathUtils.lerp(edge, 1, roundness),
    TURN + corner * THIRD + THIRD / 2 + angle,
  )
  return [CENTER_X + x, GROUND_Y + y, CENTER_Z + z]
}

export const placeAround = (radius: number, angle: number, y: number): Point => {
  const [x, , z] = at(radius, angle)
  return [CENTER_X + x, GROUND_Y + y, CENTER_Z + z]
}

/** 部屋から見て、塔の右・奥へずらした位置 */
export const placeBeside = (right: number, back: number) => {
  const [x, , z] = at(back, SKYTREE.angle)
  return { x: CENTER_X + RIGHT[0] * right + x, z: CENTER_Z + RIGHT[2] * right + z }
}

/** 部屋のほうを、どれだけ向いているか。1 で正面、負なら裏側 */
export const getFront = ([x, , z]: Point) => {
  const [facingX, , facingZ] = at(1, FACING)
  const [across, along] = [x - CENTER_X, z - CENTER_Z]
  return (across * facingX + along * facingZ) / (Math.hypot(across, along) || 1)
}

/** 丸い帯。下の高さと半径、上の高さと半径、塗り方 */
export type Band = readonly [number, number, number, number, Paint]

const HALF_SIDES = 10

/** 丸い帯を積み上げる。部屋から見える半周だけでよい */
export const addBands = ({ addQuad }: Quads, bands: readonly Band[]) => {
  const getAngle = (step: number) => FACING + (step / HALF_SIDES) * (Math.PI / 2)
  for (const [bottom, from, top, to, paint] of bands) {
    for (let step = -HALF_SIDES; step < HALF_SIDES; step++) {
      const [left, right] = [getAngle(step), getAngle(step + 1)]
      addQuad(
        [
          placeAround(from, right, bottom),
          placeAround(from, left, bottom),
          placeAround(to, left, top),
          placeAround(to, right, top),
        ],
        paint,
      )
    }
  }
}

/** 部屋のほうを向いた細い帯。遠いので、棒の厚みは要らない */
export const addStrut = (
  { addQuad }: Quads,
  from: Point,
  to: Point,
  width: number,
  paint: Paint,
) => {
  const across = (to[0] - from[0]) * RIGHT[0] + (to[2] - from[2]) * RIGHT[2]
  const up = to[1] - from[1]
  const length = Math.hypot(across, up) || 1
  const [side, rise] = [(up / length) * (width / 2), (-across / length) * (width / 2)]
  const move = ([x, y, z]: Point, sign: number): Point => [
    x + RIGHT[0] * side * sign,
    y + rise * sign,
    z + RIGHT[2] * side * sign,
  ]
  addQuad([move(from, -1), move(from, 1), move(to, 1), move(to, -1)], paint)
}
