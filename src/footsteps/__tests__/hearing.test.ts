import { describe, expect, it } from 'vitest'
import { CORRIDOR_MIDDLE, ROOM_MIDDLE } from '../../constants'
import { at, degrees } from '../../polar'
import { getTheirPan, getTheirVolume } from '../hearing'

const spot = (radius: number, angle: number) => {
  const [x, , z] = at(radius, degrees(angle))
  return { x, z }
}

describe('getTheirVolume', () => {
  it('離れるほど小さくなり、遠くの人は聞こえない', () => {
    const volumes = [0, 1.5, 3, 6, 10, 14].map((x) => getTheirVolume({ x: 0, z: 0 }, { x, z: 0 }))
    expect(volumes[0]).toBe(volumes[1])
    expect(volumes.slice(1)).toEqual([...volumes.slice(1)].sort((a, b) => b - a))
    expect(volumes.at(-1)).toBe(0)
  })

  it('近くても、部屋や席が違えば聞こえない', () => {
    expect(getTheirVolume(spot(ROOM_MIDDLE, 8), spot(ROOM_MIDDLE, 12))).toBe(0)
    expect(getTheirVolume(spot(CORRIDOR_MIDDLE, 20), spot(ROOM_MIDDLE - 4, 20))).toBe(0)
    // ボックス席 1 と、その前の通路・隣の席
    expect(getTheirVolume(spot(19.7, -50.4), spot(19.3, -50.4))).toBe(0)
    expect(getTheirVolume(spot(20, -48), spot(20, -42))).toBe(0)
    expect(getTheirVolume(spot(ROOM_MIDDLE, 14), spot(ROOM_MIDDLE, 24))).toBeGreaterThan(0)
  })
})

describe('getTheirPan', () => {
  const right = { x: 1, z: 0 }

  it('右にいる人は右から、正面の人は真ん中から聞こえる', () => {
    expect(getTheirPan({ x: 0, z: 0 }, { x: 5, z: 0 }, right)).toBeCloseTo(0.7)
    expect(getTheirPan({ x: 0, z: 0 }, { x: -5, z: 0 }, right)).toBeCloseTo(-0.7)
    expect(getTheirPan({ x: 0, z: 0 }, { x: 0, z: -5 }, right)).toBeCloseTo(0)
  })

  it('重なるほど近い人は、真ん中に寄る', () => {
    expect(getTheirPan({ x: 0, z: 0 }, { x: 0.1, z: 0 }, right)).toBeCloseTo(0.07)
  })
})
