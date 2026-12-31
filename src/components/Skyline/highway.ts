import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { at, degrees } from '../../polar'
import { GROUND_Y } from './constants'
import type { Lights } from './lights'
import { LAMP_COLORS } from './nightLights'
import type { Point, Quads } from './quads'
import { createRoute, type Route } from './traffic/routes'

/** 高架の首都高。タワーの手前を横切って、海の橋へ向かう。角度（度）と距離 */
const ROUTE: readonly [number, number][] = [
  [84, 1050],
  [104, 620],
  [128, 380],
  [156, 300],
  [183, 330],
  [200, 470],
  [207, 800],
  [203, 1250],
  [194, 1800],
  [186.5, 2200],
  [183.8, 2412],
]
/** 街の中の高さと、橋につながる所の高さ */
const HEIGHT = 15
const BRIDGE_HEIGHT = 55
const WIDTH = 17
const WALL = 1.6

const CURVE = new CatmullRomCurve3(
  ROUTE.map(([angle, distance]) => new Vector3(...at(distance, degrees(angle)))),
)
const POINTS = CURVE.getSpacedPoints(150)

/** 海に出てから、橋の高さまで上がっていく */
const getHeight = ({ x, z }: { x: number; z: number }) =>
  HEIGHT + (BRIDGE_HEIGHT - HEIGHT) * MathUtils.smoothstep(Math.hypot(x, z), 1500, 2350)

/** 高架の真下と、すぐ脇には建てない */
export const isNearHighway = ({ x, z }: { x: number; z: number }, reach: number) =>
  POINTS.some((point) => Math.hypot(point.x - x, point.z - z) < WIDTH / 2 + reach + 3)

/** 高架の上を走る車の、行きと帰りの道筋 */
export const createHighwayRoutes = (): Route[] => {
  const line = POINTS.map((point) => new Vector3(point.x, GROUND_Y + getHeight(point), point.z))
  return [line, [...line].reverse()].map((points) => createRoute(points, false))
}

/** 高架の道。夜は、街灯が光る。走る車は traffic が動かす */
export const addHighway = ({ addQuad, addBox }: Quads, { addLight }: Lights) => {
  const edges = POINTS.map((point, index) => {
    const before = POINTS[Math.max(0, index - 1)]
    const after = POINTS[Math.min(POINTS.length - 1, index + 1)]
    const length = Math.hypot(after.x - before.x, after.z - before.z)
    // 進む向きに対して右手
    const right = { x: -(after.z - before.z) / length, z: (after.x - before.x) / length }
    const height = getHeight(point)
    /** 路面からの高さ y の点 */
    const edge = (side: number, y: number): Point => [
      point.x + right.x * side,
      GROUND_Y + height + y,
      point.z + right.z * side,
    ]
    return { edge, height, yaw: Math.atan2(after.x - before.x, after.z - before.z) }
  })
  const strip = (
    side: number,
    nextSide: number,
    y: number,
    nextY: number,
    color: string,
    lampLevel = 0.12,
  ) => {
    for (let i = 1; i < edges.length; i++) {
      const [from, to] = [edges[i - 1].edge, edges[i].edge]
      addQuad([from(side, y), from(nextSide, nextY), to(nextSide, nextY), to(side, y)], {
        color,
        lamp: LAMP_COLORS.street,
        lampLevel,
      })
    }
  }
  const half = WIDTH / 2
  strip(-half, half, 0, 0, '#7f858b', 0.17)
  // 中央分離帯と、両側の壁
  strip(-0.5, 0.5, 0.4, 0.4, '#d8d8d2')
  strip(-half - 0.6, -half, WALL, WALL, '#dcdcd6')
  strip(half, half + 0.6, WALL, WALL, '#dcdcd6')
  strip(half + 0.6, half + 0.6, WALL, -2.4, '#b9bcbb')
  strip(-half - 0.6, -half - 0.6, -2.4, WALL, '#b9bcbb')

  edges.forEach(({ edge, height, yaw }, index) => {
    if (index % 3 === 0) {
      for (const side of [-half, half]) {
        addLight({ position: edge(side, 8), color: LAMP_COLORS.street, radius: 5.5 })
      }
    }
    if (index % 2 === 0) {
      const [x, , z] = edge(0, 0)
      addBox({
        x,
        y: GROUND_Y,
        z,
        width: 4,
        depth: 3,
        height: height - 2,
        yaw,
        wall: '#a9aca9',
        roof: '#a9aca9',
      })
    }
  })
}
