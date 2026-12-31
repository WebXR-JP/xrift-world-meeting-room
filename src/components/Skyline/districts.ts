import { at, degrees } from '../../polar'
import type { Random } from '../../random'
import { CITY_RADIUS, TOKYO_TOWER } from './constants'

export type DistrictKind = 'homes' | 'mixed' | 'offices' | 'park'

/** 道の向きがそろった、ひとかたまりの街 */
export interface District {
  x: number
  z: number
  yaw: number
  kind: DistrictKind
}

/** 大通りの車線の、真ん中の点 */
export interface AvenuePoint {
  x: number
  z: number
  yaw: number
}

/** 街と街の間の大通りの、幅の半分 */
export const AVENUE_HALF = 11

const PARKS: readonly [number, number][] = [
  [-92, 470],
  [-74, 640],
  [-118, 700],
  [88, 610],
  [196, 640],
]

const chooseKind = (random: Random, angle: number, distance: number): DistrictKind => {
  // 執務室の外は、低い家の多い街
  const isResidential = angle < degrees(-45) && angle > degrees(-150)
  const value = random()
  if (isResidential) return value < 0.72 ? 'homes' : 'mixed'
  if (distance < 420) return value < 0.45 ? 'offices' : 'mixed'
  if (value < 0.3) return 'offices'
  return value < 0.72 ? 'mixed' : 'homes'
}

export const createDistricts = (random: Random): District[] => {
  const [towerX, , towerZ] = at(TOKYO_TOWER.distance, TOKYO_TOWER.angle)
  const parks = PARKS.map(([angle, distance]): District => {
    const [x, , z] = at(distance, degrees(angle))
    return { x, z, yaw: random() * Math.PI, kind: 'park' }
  })
  const districts: District[] = [{ x: towerX, z: towerZ, yaw: 0.3, kind: 'park' }, ...parks]
  for (let tries = 0; tries < 900; tries++) {
    const angle = (random() * 2 - 1) * Math.PI
    const distance = (CITY_RADIUS + 120) * Math.sqrt(random())
    const [x, , z] = at(distance, angle)
    if (districts.some((other) => Math.hypot(other.x - x, other.z - z) < 190)) continue
    districts.push({ x, z, yaw: random() * Math.PI, kind: chooseKind(random, angle, distance) })
  }
  return districts
}

/** 隣の街との境目までの距離 */
export const getMargin = (spot: { x: number; z: number }, district: District, other: District) => {
  const gap = Math.hypot(other.x - district.x, other.z - district.z)
  const mine = (spot.x - district.x) ** 2 + (spot.z - district.z) ** 2
  const theirs = (spot.x - other.x) ** 2 + (spot.z - other.z) ** 2
  return (theirs - mine) / (2 * gap)
}

/** 街と街の境目を通る大通り。1 本ずつ、端から端まで等しい間隔の点で返す */
export const createAvenues = (districts: readonly District[]): AvenuePoint[][] =>
  districts.flatMap((district, index) =>
    districts.slice(index + 1).map((other): AvenuePoint[] => {
      const gap = Math.hypot(other.x - district.x, other.z - district.z)
      if (gap > 480) return []
      const middle = { x: (district.x + other.x) / 2, z: (district.z + other.z) / 2 }
      const direction = { x: -(other.z - district.z) / gap, z: (other.x - district.x) / gap }
      const yaw = Math.atan2(direction.x, direction.z)
      return Array.from({ length: 61 }, (_, step) => ({
        x: middle.x + direction.x * (step - 30) * 9,
        z: middle.z + direction.z * (step - 30) * 9,
        yaw,
      })).filter(
        (spot) =>
          Math.hypot(spot.x, spot.z) < CITY_RADIUS &&
          districts.every(
            (third) =>
              third === district || third === other || getMargin(spot, district, third) > 0,
          ),
      )
    }),
  )
