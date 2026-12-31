import { describe, expect, it } from 'vitest'
import { createBuildings } from '../components/Skyline/city'
import { EYE_Y, GROUND_Y, TOKYO_TOWER } from '../components/Skyline/constants'
import { createPlan } from '../components/Skyline/plan'
import { TOWER_LOTS } from '../components/Skyline/towers'
import { ROWS } from '../components/StageRoom/constants'
import { ROOM_MIDDLE, WINDOW_SIDE } from '../constants'
import { fromHall } from '../hall'
import { at, degrees } from '../polar'

const plan = createPlan()
const buildings = [...createBuildings(plan.lots), ...TOWER_LOTS]
const [towerX, , towerZ] = at(TOKYO_TOWER.distance, TOKYO_TOWER.angle)

/** その位置から塔を見たとき、手前の建物が塔をどの高さまで隠すか */
const getHiddenHeight = ([x, , z]: readonly number[]) => {
  const toTower = { x: towerX - x, z: towerZ - z }
  const distance = Math.hypot(toTower.x, toTower.z)
  const hidden = buildings.map((building) => {
    const offset = { x: building.x - x, z: building.z - z }
    const ahead = (offset.x * toTower.x + offset.z * toTower.z) / distance
    const aside = Math.abs(offset.x * toTower.z - offset.z * toTower.x) / distance
    // 塔の幅の中に、建物の端がかかっているか
    const reach = Math.hypot(building.width, building.depth) / 2
    const isInFront = ahead > 0 && ahead < distance && aside < 30 * (ahead / distance) + reach
    if (!isInFront) return 0
    const eye = EYE_Y - GROUND_Y
    return eye + ((building.height - eye) * distance) / ahead
  })
  return Math.max(0, ...hidden)
}

describe('東京タワーの見え方', () => {
  it.each([
    ['受付', [0, 0, 5]],
    ['ラウンジの真ん中', at(ROOM_MIDDLE, Math.PI)],
    ['ラウンジの左の窓ぎわ', at(WINDOW_SIDE, degrees(140))],
    ['ラウンジの右の窓ぎわ', at(WINDOW_SIDE, degrees(215))],
    ['発表ステージの最前列', fromHall(ROWS[0].x, ROWS[0].z)],
    ['発表ステージの最後列', fromHall(ROWS[3].x, ROWS[3].z)],
  ])('%s から、足元のほかは隠れない', (_, position) => {
    expect(getHiddenHeight(position)).toBeLessThan(TOKYO_TOWER.height * 0.16)
  })
})

describe('街の区画', () => {
  it('建物は街の広さに収まり、自分のいる建物には重ならない', () => {
    expect(plan.lots.length).toBeGreaterThan(2000)
    for (const { x, z } of plan.lots) {
      expect(Math.hypot(x, z)).toBeLessThan(900)
      expect(Math.hypot(x, z)).toBeGreaterThan(50)
    }
  })
})
