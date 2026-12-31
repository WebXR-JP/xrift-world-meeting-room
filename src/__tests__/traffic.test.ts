import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { GROUND_Y } from '../components/Skyline/constants'
import { createHighwayRoutes } from '../components/Skyline/highway'
import { createPlan } from '../components/Skyline/plan'
import { createTraffic } from '../components/Skyline/traffic/cars'
import { createAvenueRoutes, createRoute, type Route } from '../components/Skyline/traffic/routes'
import { createRandom } from '../random'

const { roads } = createPlan()
const avenueRoutes = createAvenueRoutes(roads, createRandom(5))
const routes = [...avenueRoutes, ...createHighwayRoutes()]
const getLength = ({ points, step, isLoop }: Route) => step * (points.length - (isLoop ? 0 : 1))

describe('createRoute', () => {
  const square = [
    [0, 0],
    [40, 0],
    [40, 40],
    [0, 40],
  ].map(([x, z]) => new Vector3(x, 0, z))

  it('折れ線を、長さを変えずに等しい間隔で区切る', () => {
    const route = createRoute(square, false)
    expect(getLength(route)).toBeCloseTo(120)
    expect(route.points[0].toArray()).toEqual([0, 0, 0])
    expect(route.points.at(-1)?.distanceTo(square[3])).toBeCloseTo(0)
  })

  it('輪では、最後の点の次が最初の点になる', () => {
    const route = createRoute(square, true)
    expect(getLength(route)).toBeCloseTo(160)
    expect(route.points.at(-1)?.distanceTo(route.points[0])).toBeCloseTo(route.step)
  })
})

describe('車の道筋', () => {
  it('途切れず、急に折れない', () => {
    for (const { points, step, isLoop } of routes) {
      const line = isLoop ? [...points, points[0], points[1]] : points
      const sides = line.slice(1).map((point, index) => point.clone().sub(line[index]))
      for (const side of sides) expect(side.length()).toBeLessThan(step * 1.01)
      sides.slice(1).forEach((side, index) => {
        expect(side.angleTo(sides[index])).toBeLessThan(1.1)
      })
    }
  })

  it('同じ道を同じ向きに走る道筋は、重ならない', () => {
    const taken = new Map<string, number>()
    avenueRoutes.forEach(({ points }, order) => {
      points.slice(1).forEach((point, index) => {
        const heading = point.clone().sub(points[index])
        const turn = Math.round((Math.atan2(heading.x, heading.z) / Math.PI) * 4) & 7
        const key = `${Math.round(point.x / 6)},${Math.round(point.z / 6)},${turn}`
        taken.set(key, taken.get(key) === undefined || taken.get(key) === order ? order : -1)
      })
    })
    const shared = [...taken.values()].filter((order) => order < 0).length
    expect(shared / taken.size).toBeLessThan(0.02)
  })

  it('大通りは地面を、首都高は高架の上を走る', () => {
    for (const { points } of avenueRoutes) {
      for (const { y } of points) expect(y).toBeCloseTo(GROUND_Y)
    }
    for (const { points } of createHighwayRoutes()) {
      for (const { y } of points) expect(y).toBeGreaterThan(GROUND_Y + 10)
    }
  })
})

describe('走る車', () => {
  const { bodies, lamps } = createTraffic(roads)

  it('描く量が増えすぎない', () => {
    const count = bodies.getAttribute('road').count
    expect(count).toBeGreaterThan(500)
    expect(count).toBeLessThan(3500)
    expect(lamps.getAttribute('road').count).toBe(count)
  })
})
