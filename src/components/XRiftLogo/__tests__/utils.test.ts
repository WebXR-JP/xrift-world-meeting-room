import { Box2 } from 'three'
import { describe, expect, it } from 'vitest'
import { LOGOS } from '../paths'
import { parsePath } from '../utils'

const getBox = (paths: readonly string[]) =>
  new Box2().setFromPoints(paths.flatMap((d) => parsePath(d).getPoints(24)))

describe('parsePath', () => {
  it('始点と曲線を読み、上下を返す', () => {
    const shape = parsePath('M1 2C3 4 5 6 7 8C9 10 11 12 13 14Z')
    expect(shape.curves).toHaveLength(2)
    expect(shape.getPoint(0).toArray()).toEqual([1, -2])
    expect(shape.getPoint(1).toArray()).toEqual([13, -14])
    expect(shape.holes).toHaveLength(0)
  })

  it('2 つ目からの輪郭を、抜きにする', () => {
    const shape = parsePath('M0 0C1 0 2 0 3 0ZM1 1C1 1 2 2 2 1Z')
    expect(shape.holes).toHaveLength(1)
  })

  it.each([
    'full',
    'symbol',
  ] as const)('%s は、配布している画像の大きさいっぱいに収まる', (type) => {
    const { width, height, paths } = LOGOS[type]
    const box = getBox(paths)
    expect(box.min.x).toBeGreaterThanOrEqual(-1)
    expect(box.max.x).toBeLessThanOrEqual(width + 1)
    expect(box.max.x - box.min.x).toBeGreaterThan(width * 0.97)
    expect(box.max.y - box.min.y).toBeGreaterThan(height * 0.97)
    expect(box.max.y - box.min.y).toBeLessThanOrEqual(height + 1)
  })

  it('抜きがあるのは、マークと R だけ', () => {
    const holes = LOGOS.full.paths.map((d) => parsePath(d).holes.length)
    expect(holes.filter((count) => count > 0)).toEqual([1, 1])
  })
})
