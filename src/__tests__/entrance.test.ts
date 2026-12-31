import { describe, expect, it } from 'vitest'
import { TOWER } from '../constants'
import { DOOR_ARC, isSolidFor, opensFor, toDoorSpot } from '../entrance'
import { at } from '../polar'
import { ROOMS } from '../rooms'

const OUTSIDE = { across: 0, outward: 1.2 }
const INSIDE = { across: 0, outward: -1.2 }
const IN_DOORWAY = { across: 0, outward: 0.3 }
const FAR_OUTSIDE = { across: 0, outward: 4 }

const toFloor = (radius: number, angle: number) => {
  const [x, , z] = at(radius, angle)
  return { x, z }
}

describe('toDoorSpot', () => {
  it('ドアの真ん中が原点で、廊下側がプラス、部屋の中がマイナス', () => {
    for (const { entrance } of ROOMS) {
      const outside = toDoorSpot(entrance, toFloor(TOWER.front - 1, entrance.angle))
      expect(outside.across).toBeCloseTo(0)
      expect(outside.outward).toBeCloseTo(1)
      const inside = toDoorSpot(entrance, toFloor(TOWER.front + 1, entrance.angle))
      expect(inside.outward).toBeCloseTo(-1)
    }
  })

  it('横のずれは、時計回りがプラス', () => {
    for (const { entrance } of ROOMS) {
      const angle = entrance.angle + 1 / TOWER.front
      expect(toDoorSpot(entrance, toFloor(TOWER.front, angle)).across).toBeCloseTo(1)
    }
  })
})

describe('入り口', () => {
  it('ドアも、開いた先の戸袋の分も、部屋の範囲に収まる', () => {
    for (const { entrance, from, to } of ROOMS) {
      const edges = [DOOR_ARC / 2, -DOOR_ARC * 1.5].map(
        (offset) => entrance.angle + entrance.side * offset,
      )
      for (const edge of edges) {
        expect(edge).toBeGreaterThan(from)
        expect(edge).toBeLessThan(to)
      }
    }
  })
})

describe('opensFor', () => {
  it('ロックしていなければ、どちら側から近づいても開く', () => {
    expect(opensFor(OUTSIDE, false)).toBe(true)
    expect(opensFor(INSIDE, false)).toBe(true)
  })

  it('ロック中は、中から近づいた人の前でだけ開く', () => {
    expect(opensFor(OUTSIDE, true)).toBe(false)
    expect(opensFor(INSIDE, true)).toBe(true)
  })

  it('離れている人や、横の操作パネルの前の人では開かない', () => {
    expect(opensFor(FAR_OUTSIDE, false)).toBe(false)
    expect(opensFor({ across: -1.48, outward: -0.8 }, false)).toBe(false)
  })
})

describe('isSolidFor', () => {
  it('閉まっているドアにはぶつかり、開けば通れる', () => {
    expect(isSolidFor(OUTSIDE, { wasSolid: true, isOpen: false, isLocked: false })).toBe(true)
    expect(isSolidFor(OUTSIDE, { wasSolid: true, isOpen: true, isLocked: false })).toBe(false)
  })

  it('ロック中は、中の人のために開いていても外からは通れない', () => {
    const opened = { wasSolid: true, isOpen: true, isLocked: true }
    expect(isSolidFor(OUTSIDE, opened)).toBe(true)
    expect(isSolidFor(IN_DOORWAY, opened)).toBe(true)
    expect(isSolidFor(INSIDE, opened)).toBe(false)
  })

  it('入り口に立っている人には、離れるまで壁を出さない', () => {
    const closing = { wasSolid: false, isOpen: false, isLocked: true }
    expect(isSolidFor(IN_DOORWAY, closing)).toBe(false)
    expect(isSolidFor(OUTSIDE, closing)).toBe(true)
  })
})
