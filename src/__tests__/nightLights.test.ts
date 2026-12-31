import { describe, expect, it } from 'vitest'
import { createBuildings } from '../components/Skyline/city'
import { BAY, GROUND_Y } from '../components/Skyline/constants'
import { createLights } from '../components/Skyline/lights'
import { addNightLights } from '../components/Skyline/nightLights'
import { createPlan } from '../components/Skyline/plan'
import { toPolar } from '../polar'

const createNight = () => {
  const plan = createPlan()
  const lights = createLights()
  addNightLights(lights, plan, createBuildings(plan.lots))
  const { spot, kind } = lights.build().attributes
  return Array.from({ length: spot.count }, (_, index) => ({
    x: spot.getX(index),
    y: spot.getY(index),
    z: spot.getZ(index),
    radius: kind.getX(index),
    phase: kind.getY(index),
  }))
}
const lights = createNight()

describe('夜の街の明かり', () => {
  it('地面より下には置かない', () => {
    expect(Math.min(...lights.map(({ y }) => y))).toBeGreaterThan(GROUND_Y)
  })

  it('点滅するのは、高い所にある赤い灯だけ', () => {
    const blinking = lights.filter(({ phase }) => phase >= 0)
    expect(blinking.length).toBeGreaterThan(10)
    expect(Math.min(...blinking.map(({ y }) => y)) - GROUND_Y).toBeGreaterThan(80)
  })

  it('手前の海には、船の明かりがまばらにあるだけ', () => {
    const onSea = lights.filter(({ x, y, z }) => {
      const { radius, angle } = toPolar({ x, z })
      const turned = angle < 0 ? angle + Math.PI * 2 : angle
      const isInBay = turned > BAY.from + 0.05 && turned < BAY.to - 0.05
      return y < 0 && isInBay && radius > BAY.distance + 200 && radius < 3500
    })
    expect(onSea.length).toBeLessThanOrEqual(16)
  })
})
