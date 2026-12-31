import { at, degrees } from '../../polar'
import { createRandom, pick, type Random } from '../../random'
import { placeIn } from './area'
import type { Building } from './city'
import { BAY, CITY_RADIUS, GROUND_Y, TOKYO_TOWER } from './constants'
import { AVENUE_HALF, type AvenuePoint } from './districts'
import type { Lights } from './lights'
import type { Point } from './quads'
import { addSkytreeLights } from './skytree'
import { TOWER_LOTS } from './towers'

export const LAMP_COLORS = {
  street: '#ffb45e',
  white: '#ffe9c8',
  cool: '#dbe8ff',
  beacon: '#ff2410',
} as const

const FAR_COLORS = ['#ffb45e', '#ffc98a', '#ffe9c8', '#ffe9c8', '#dbe8ff', '#ff9a4a'] as const

/** 大通りの街灯 */
const addAvenueLights = ({ addLight }: Lights, avenues: readonly AvenuePoint[]) => {
  avenues.forEach((point, index) => {
    if (index % 4 === 0) {
      for (const side of [-1, 1]) {
        const { x, z } = placeIn(point, side * (AVENUE_HALF - 2), 0)
        addLight({
          position: [x, GROUND_Y + 9, z],
          color: LAMP_COLORS.street,
          radius: 5.5,
          level: 0.9,
        })
      }
    }
  })
}

/** 建物の前の細い道の明かりと、店の明かり */
const addLotLights = ({ addLight }: Lights, buildings: readonly Building[], random: Random) => {
  for (const building of buildings) {
    if (random() > (building.kind === 'homes' ? 0.42 : 0.8)) continue
    const { x, z } = placeIn(
      building,
      (random() - 0.5) * building.width,
      building.front * (building.depth / 2 + 2.4),
    )
    const isShop = building.kind !== 'homes' && random() < 0.5
    addLight({
      position: [x, GROUND_Y + (isShop ? 3 : 5.5), z],
      color: isShop ? pick(random, FAR_COLORS) : LAMP_COLORS.white,
      radius: isShop ? 5 : 3.2,
      level: 0.35 + random() * 0.45,
    })
  }
}

/** 高いビルの屋上の、赤い航空障害灯 */
const BEACON_HEIGHT = 88
const addBeacons = ({ addLight }: Lights, buildings: readonly Building[], random: Random) => {
  for (const tower of [...buildings, ...TOWER_LOTS]) {
    if (tower.height < BEACON_HEIGHT) continue
    const phase = random() * Math.PI * 2
    for (const side of [-1, 1]) {
      const { x, z } = placeIn(tower, (side * tower.width) / 2, (-side * tower.depth) / 2)
      const y = GROUND_Y + tower.height + 1
      addLight({ position: [x, y, z], color: LAMP_COLORS.beacon, radius: 3.6, phase })
      if (tower.height < 170) continue
      addLight({
        position: [x, y - tower.height * 0.4, z],
        color: LAMP_COLORS.beacon,
        radius: 3,
        phase,
      })
    }
  }
}

/** 街の外の、地平線まで続く明かり */
const addDistantLights = ({ addLight }: Lights, random: Random) => {
  for (let i = 0; i < 2600; i++) {
    const angle = random() * Math.PI * 2
    const distance = CITY_RADIUS * 9 ** (random() ** 1.3)
    if (angle > BAY.from - 0.02 && angle < BAY.to + 0.02 && distance > BAY.distance - 40) continue
    const height = 4 + random() ** 3 * 46
    addLight({
      position: at(distance, angle, GROUND_Y + height),
      color: pick(random, FAR_COLORS),
      radius: 3.4 * (distance / CITY_RADIUS),
      level: 0.25 + random() ** 2 * 0.75,
    })
  }
  // 対岸の埋立地と、海に浮かぶ船
  for (let i = 0; i < 260; i++) {
    const isShip = i < 16
    const angle = BAY.from + (BAY.to - BAY.from) * (0.05 + random() * 0.9)
    const distance = isShip ? 1900 + random() * 1700 : 3600 + random() * 2200
    addLight({
      position: at(distance, angle, GROUND_Y + (isShip ? 8 : 6 + random() * 40)),
      color: pick(random, FAR_COLORS),
      radius: isShip ? 7 : 13,
      level: isShip ? 0.6 : 0.3 + random() * 0.5,
    })
  }
}

/** 東京タワーのまわりに、ライトアップの光をにじませる */
const addTowerAura = ({ addLight }: Lights) => {
  const { distance, angle } = TOKYO_TOWER
  const place = (y: number): Point => at(distance - 20, angle, GROUND_Y + y)
  addLight({ position: place(120), color: '#ff7a22', radius: 230, level: 0.16, isHazy: true })
  addLight({ position: place(40), color: '#ff9440', radius: 120, level: 0.3, isHazy: true })
  addLight({ position: place(152), color: '#ffd9a0', radius: 46, level: 0.3, isHazy: true })
  addLight({ position: place(334), color: LAMP_COLORS.beacon, radius: 7, phase: 0 })
}

/** 街の明かりで、明るい星だけが見える */
const addStars = ({ addLight }: Lights, random: Random) => {
  const DISTANCE = 920
  for (let i = 0; i < 260; i++) {
    const elevation = degrees(7 + random() * 75)
    const angle = random() * Math.PI * 2
    addLight({
      position: at(Math.cos(elevation) * DISTANCE, angle, Math.sin(elevation) * DISTANCE),
      color: pick(random, ['#ffffff', '#dbe8ff', '#ffeed8']),
      radius: 1.9,
      level: 0.12 + random() ** 3 * 0.7,
    })
  }
}

export const addNightLights = (
  lights: Lights,
  { avenues }: { avenues: readonly AvenuePoint[] },
  buildings: readonly Building[],
) => {
  const random = createRandom(113)
  addAvenueLights(lights, avenues)
  addLotLights(lights, buildings, random)
  addBeacons(lights, buildings, random)
  addDistantLights(lights, random)
  addTowerAura(lights)
  addSkytreeLights(lights)
  addStars(lights, random)
}
