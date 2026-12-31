import { at, toPolar } from '../../polar'
import { createRandom, type Random } from '../../random'
import { type Area, getCorners, placeIn } from './area'
import { CITY_RADIUS, TOKYO_TOWER } from './constants'
import {
  AVENUE_HALF,
  createAvenues,
  createDistricts,
  type District,
  type DistrictKind,
  getMargin,
} from './districts'
import { isNearHighway } from './highway'
import { TOWER_LOTS } from './towers'

/** 建物 1 棟分の土地 */
export interface Lot extends Area {
  kind: Exclude<DistrictKind, 'park'>
  /** 道に面している側 */
  front: 1 | -1
}

const GRIDS = {
  homes: { width: 54, depth: 28, road: 6, rows: 2, lot: 12 },
  mixed: { width: 66, depth: 40, road: 9, rows: 2, lot: 19 },
  offices: { width: 70, depth: 38, road: 13, rows: 1, lot: 32 },
  park: { width: 34, depth: 34, road: 0, rows: 0, lot: 0 },
} as const

/** 自分のいる建物の敷地 */
const OWN_SITE = 58

/** 大通りにも、ほかの街にもはみ出さないか */
const isInside = (area: Area, district: District, districts: readonly District[]) => {
  const distance = Math.hypot(area.x, area.z)
  if (distance > CITY_RADIUS || distance < OWN_SITE + Math.max(area.width, area.depth) / 2)
    return false
  return getCorners(area).every((corner) =>
    districts.every(
      (other) => other === district || getMargin(corner, district, other) > AVENUE_HALF,
    ),
  )
}

const splitBlock = (block: Area, kind: Lot['kind'], random: Random): Lot[] => {
  const { rows, lot } = GRIDS[kind]
  const depth = block.depth / rows
  return Array.from({ length: rows }, (_, row): Lot[] => {
    const lots: Lot[] = []
    let start = 0
    while (block.width - start > lot * 0.7) {
      const rest = block.width - start
      const width = rest < lot * 1.7 ? rest : lot * (0.75 + random() * 0.6)
      const across = start + width / 2 - block.width / 2
      const center = placeIn(block, across, (row + 0.5) * depth - block.depth / 2)
      const front = row === 0 && rows > 1 ? -1 : 1
      lots.push({ ...center, width: width - 1.6, depth: depth - 1.6, yaw: block.yaw, kind, front })
      start += width
    }
    return lots
  }).flat()
}

/** 境目にかかって建てられない土地を 4 つに割り、小さな建物を建てる */
const divideLot = (lot: Lot): Lot[] => {
  if (lot.kind === 'homes') return []
  const width = lot.width / 2 - 1
  const depth = lot.depth / 2 - 1
  return [-1, 1].flatMap((side) =>
    ([-1, 1] as const).map((front): Lot => {
      const center = placeIn(lot, (side * lot.width) / 4, (front * lot.depth) / 4)
      return { ...lot, ...center, width, depth, kind: 'mixed', front }
    }),
  )
}

/** 街を碁盤の目に区切る。境目にかかる所は、入る建物だけを残す */
const fillDistrict = (district: District, districts: readonly District[], random: Random) => {
  const { kind, yaw } = district
  const { width, depth, road } = GRIDS[kind]
  const columns = Math.ceil(260 / (width + road))
  const rows = Math.ceil(260 / (depth + road))
  const lots: Lot[] = []
  const parks: Area[] = []
  for (let column = -columns; column <= columns; column++) {
    for (let row = -rows; row <= rows; row++) {
      const center = placeIn(district, column * (width + road), row * (depth + road))
      const block = { ...center, width, depth, yaw }
      if (kind !== 'park') lots.push(...splitBlock(block, kind, random))
      else if (isInside(block, district, districts)) parks.push(block)
    }
  }
  const canBuild = (lot: Lot) => isInside(lot, district, districts)
  return {
    lots: lots.flatMap((lot) => (canBuild(lot) ? [lot] : divideLot(lot).filter(canBuild))),
    parks,
  }
}

/** 東京タワーの足元の公園に入っているか */
const isInTowerPark = ({ x, z }: { x: number; z: number }) => {
  const [towerX, , towerZ] = at(TOKYO_TOWER.distance, TOKYO_TOWER.angle)
  return Math.hypot(x - towerX, z - towerZ) < TOKYO_TOWER.parkRadius
}

/** 目印のビルの敷地に入っているか */
const isOnTowerLot = ({ x, z, width, depth }: Area) =>
  TOWER_LOTS.some(
    (tower) => Math.hypot(tower.x - x, tower.z - z) < (tower.width + Math.max(width, depth)) * 0.62,
  )

/** 街の区画と土地。道の向きを街ごとに変えて、東京らしい不ぞろいな並びにする */
export const createPlan = () => {
  const random = createRandom(23)
  const districts = createDistricts(random)
  const filled = districts.map((district) => fillDistrict(district, districts, random))
  const lots = filled
    .flatMap((district) => district.lots)
    .filter((lot) => !isInTowerPark(lot) && !isOnTowerLot(lot))
    .filter((lot) => !isNearHighway(lot, Math.max(lot.width, lot.depth) / 2))
  const roads = createAvenues(districts)
  return { lots, parks: filled.flatMap(({ parks }) => parks), roads, avenues: roads.flat() }
}

/** 手前の建物が東京タワーを隠さない高さ。塔の向きから外れていれば、いくらでも高くてよい */
export const getHeightLimit = (lot: Area, eyeHeight: number) => {
  const { radius, angle } = toPolar(lot)
  const spread = Math.atan2(75 + lot.width, radius)
  const isInFront = Math.abs(angle - TOKYO_TOWER.angle) < spread && radius < TOKYO_TOWER.distance
  if (!isInFront) return Number.POSITIVE_INFINITY
  return Math.max(8, eyeHeight * (1 - radius / TOKYO_TOWER.distance) * 0.85)
}
