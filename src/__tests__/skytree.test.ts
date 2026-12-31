import { describe, expect, it } from 'vitest'
import { at } from '../polar'
import { GROUND_Y, SKYTREE } from '../components/Skyline/constants'
import { getRadius, placeOnBody } from '../components/Skyline/skytree/shape'

const [centerX, , centerZ] = at(SKYTREE.distance, SKYTREE.angle)
/** 三角形の 1 辺の、端から真ん中までの、中心からの距離 */
const measure = (y: number) =>
  [0, 0.25, 0.5].map((side) => {
    const [x, , z] = placeOnBody(30, side, y)
    return Math.hypot(x - centerX, z - centerZ)
  })

describe('スカイツリーの形', () => {
  it('足元は三角形で、角が辺の真ん中の 2 倍遠い', () => {
    const [corner, , middle] = measure(0)
    expect(corner / middle).toBeCloseTo(2)
  })

  it('高さ 320m から上は円になる', () => {
    for (const y of [320, 440]) {
      for (const distance of measure(y)) expect(distance).toBeCloseTo(30)
    }
  })

  it('高さは地面から測る', () => {
    expect(placeOnBody(30, 0, 100)[1]).toBe(GROUND_Y + 100)
  })

  it('表に無い高さの半径は、前後の間を取る', () => {
    const profile = [
      [0, 30],
      [100, 20],
    ] as const
    expect(getRadius(profile, 50)).toBeCloseTo(25)
    expect(getRadius(profile, -10)).toBe(30)
    expect(getRadius(profile, 200)).toBe(20)
  })
})
