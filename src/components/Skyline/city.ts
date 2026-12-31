import { at } from '../../polar'
import { createRandom, pick, type Random } from '../../random'
import { BAY, CITY_RADIUS, GROUND_Y, SKYTREE } from './constants'
import type { Facade } from './facades'
import { type Area, placeIn } from './area'
import { getHeightLimit, type Lot } from './plan'
import type { Quads } from './quads'

export interface Building extends Lot {
  height: number
  facade: Facade
}

const WALLS = [
  '#ece7de',
  '#e2dccf',
  '#d3c9b9',
  '#f2f0ea',
  '#cfd3d5',
  '#c2a890',
  '#b4bcc2',
  '#dfdbd3',
  '#a07f69',
  '#8f979d',
] as const
const GLASSES = ['#e4eef4', '#cfe0ea', '#dfe6e6', '#bccdd9'] as const
const ROOFS = ['#bdbeba', '#aeb1af', '#cfccc3', '#98a893', '#a5aeb2', '#c4c2bc'] as const
const HOUSE_ROOFS = ['#747a80', '#8d7567', '#656d75', '#a09d97', '#5b636c', '#b3aea5'] as const
const TREES = ['#4f6f3e', '#5d7d47', '#456339', '#6b8850'] as const

const chooseHeight = (random: Random, { kind }: Lot, distance: number) => {
  const value = random()
  if (kind === 'homes') return 7 + value * 5
  if (kind === 'mixed') return 13 + value ** 2 * 34
  // 近くほど高いビルが多い
  if (random() < 0.12) return 92 + value * 44
  return 28 + value ** 1.5 * (distance < 420 ? 66 : 48)
}

const chooseFacade = (random: Random, { kind }: Lot, height: number): Facade => {
  if (kind === 'homes') return 'homes'
  if (kind === 'mixed') return random() < 0.62 ? 'homes' : 'offices'
  return random() < (height > 80 ? 0.7 : 0.3) ? 'glass' : 'offices'
}

export const createBuildings = (lots: readonly Lot[]): Building[] => {
  const random = createRandom(5)
  return lots.map((lot) => {
    const wanted = chooseHeight(random, lot, Math.hypot(lot.x, lot.z))
    const height = Math.min(wanted, getHeightLimit(lot, -GROUND_Y))
    // 高いビルは敷地いっぱいに建てず、まわりを空ける
    const slim = height > 80 ? 0.78 : 1
    return {
      ...lot,
      width: lot.width * slim,
      depth: lot.depth * slim,
      height,
      facade: chooseFacade(random, lot, height),
    }
  })
}

/** 屋上の階段室や空調の箱 */
const addRooftop = ({ addBox }: Quads, building: Building, random: Random) => {
  const { width, depth, height, yaw } = building
  const count = 1 + Math.floor(random() * 3)
  for (let i = 0; i < count; i++) {
    const size = Math.min(width, depth) * (0.16 + random() * 0.24)
    const center = placeIn(
      building,
      (random() - 0.5) * (width - size) * 0.8,
      (random() - 0.5) * (depth - size) * 0.8,
    )
    addBox({
      ...center,
      y: GROUND_Y + height,
      width: size * (1 + random()),
      depth: size,
      height: 2 + random() * 3.5,
      yaw,
      wall: '#d9d9d4',
      roof: pick(random, ROOFS),
    })
  }
}

export const addBuildings = (quads: Quads, buildings: readonly Building[]) => {
  const random = createRandom(9)
  for (const building of buildings) {
    const { x, z, height, facade, kind } = building
    const wall = pick(random, facade === 'glass' ? GLASSES : WALLS)
    quads.addBox({
      ...building,
      y: GROUND_Y,
      wall,
      roof: pick(random, kind === 'homes' ? HOUSE_ROOFS : ROOFS),
      facade,
    })
    if (kind !== 'homes' && height < 146 && Math.hypot(x, z) < 520)
      addRooftop(quads, building, random)
  }
}

/** 公園の木。低い角ばったドームにする */
export const addTrees = ({ addQuad }: Quads, parks: readonly Area[]) => {
  const random = createRandom(31)
  for (const park of parks) {
    for (let i = 0; i < 5; i++) {
      const { x, z } = placeIn(park, (random() - 0.5) * park.width, (random() - 0.5) * park.depth)
      const radius = 5.5 + random() * 4.5
      const turn = random() * Math.PI
      const color = pick(random, TREES)
      const point = (step: number, scale: number, y: number): [number, number, number] => {
        const angle = turn + (step / 5) * Math.PI * 2
        return [
          x + Math.sin(angle) * radius * scale,
          GROUND_Y + y,
          z + Math.cos(angle) * radius * scale,
        ]
      }
      const top: [number, number, number] = [x, GROUND_Y + radius * 1.75, z]
      for (let step = 0; step < 5; step++) {
        addQuad(
          [
            point(step, 1, 1),
            point(step + 1, 1, 1),
            point(step + 1, 0.8, radius * 1.1),
            point(step, 0.8, radius * 1.1),
          ],
          { color },
        )
        addQuad([point(step, 0.8, radius * 1.1), point(step + 1, 0.8, radius * 1.1), top, top], {
          color,
        })
      }
    }
  }
}

/** 街の外の、かすんだ建物。遠くほどまばらに、大きめに置く */
export const addDistantCity = ({ addBox }: Quads) => {
  const random = createRandom(47)
  // スカイツリーの足元は空ける
  const [treeX, , treeZ] = at(SKYTREE.distance, SKYTREE.angle)
  for (let i = 0; i < 5400; i++) {
    const angle = random() * Math.PI * 2
    const distance = CITY_RADIUS * 10 ** (random() ** 1.7)
    const isSea = angle > BAY.from - 0.03 && angle < BAY.to + 0.03 && distance > BAY.distance - 80
    const scale = (distance / CITY_RADIUS) ** 0.6
    const height = (9 + random() ** 4 * 74) * scale ** 0.5
    if (isSea) continue
    const [x, , z] = at(distance, angle)
    if (Math.hypot(x - treeX, z - treeZ) < 110) continue
    addBox({
      x,
      y: GROUND_Y - 4,
      z,
      width: (14 + random() * 22) * scale,
      depth: (14 + random() * 18) * scale,
      height: height + 4,
      yaw: random() * Math.PI,
      wall: pick(random, WALLS),
      roof: pick(random, ROOFS),
      facade: distance < 1800 ? 'offices' : undefined,
    })
  }
}
