import { at } from '../../polar'
import { GROUND_Y, HORIZON } from './constants'
import { LAMP_SCALE } from './facades'
import { toGroundMap } from './groundMap'
import type { Point, Quads } from './quads'

const RINGS = 44
const SEGMENTS = 72
const NEAREST = 24

/** 地平線まで続く地面。遠くほど粗い輪に分ける */
export const addGround = ({ addQuad }: Quads) => {
  const radii = Array.from(
    { length: RINGS + 1 },
    (_, index) => NEAREST * (HORIZON / NEAREST) ** (index / RINGS),
  )
  for (let ring = 0; ring < RINGS; ring++) {
    for (let segment = 0; segment < SEGMENTS; segment++) {
      const corner = (radius: number, step: number): Point =>
        at(radius, (step / SEGMENTS) * Math.PI * 2, GROUND_Y)
      const corners: [Point, Point, Point, Point] = [
        corner(radii[ring], segment),
        corner(radii[ring], segment + 1),
        corner(radii[ring + 1], segment + 1),
        corner(radii[ring + 1], segment),
      ]
      addQuad(corners, {
        color: '#ffffff',
        // 光る強さは、夜の図（groundLights）で決まる
        lamp: '#ffffff',
        lampLevel: 1 / LAMP_SCALE,
        spots: corners.map(([x, , z]) => toGroundMap({ x, z })),
      })
    }
  }
}
