import { at, degrees } from '../../polar'
import { BRIDGE, GROUND_Y } from './constants'
import type { Point, Quads } from './quads'

/** 海に架かる、白いつり橋 */
export const addBridge = ({ addBeam, addBox }: Quads) => {
  const [centerX, , centerZ] = at(BRIDGE.distance, BRIDGE.angle)
  // 見る向きに対して斜めに架けて、奥行きを出す
  const heading = BRIDGE.angle + degrees(62)
  const [dirX, , dirZ] = at(1, heading)
  const point = (along: number, y: number): Point => [
    centerX + dirX * along,
    GROUND_Y + y,
    centerZ + dirZ * along,
  ]
  const paint = { color: '#f6f6f2', haze: 0.55, lamp: '#dfeaff', lampLevel: 0.42 }
  const DECK = 52
  const TOP = 136
  const SPAN = 285
  addBeam(point(-900, DECK), point(900, DECK), 9, paint)
  addBeam(point(-900, DECK - 13), point(900, DECK - 13), 5, paint)
  for (const side of [-1, 1]) {
    const [x, , z] = point(side * SPAN, 0)
    addBox({
      x,
      y: GROUND_Y,
      z,
      width: 26,
      depth: 13,
      height: TOP,
      yaw: -heading,
      wall: '#f6f6f2',
      roof: '#ffffff',
      haze: 0.55,
      lamp: '#f2f6ff',
      lampLevel: 0.72,
      taper: 0.82,
    })
    addBeam(point(side * SPAN, TOP), point(side * 620, DECK), 3.4, paint)
    for (let along = 330; along < 900; along += 90) {
      addBeam(point(side * along, 0), point(side * along, DECK), 7, paint)
    }
  }
  // 塔と塔の間で垂れ下がるケーブルと、橋を吊る線
  const sag = (along: number) => DECK + 6 + (TOP - DECK - 6) * (along / SPAN) ** 2
  for (let along = -SPAN; along < SPAN; along += 38) {
    const next = Math.min(SPAN, along + 38)
    addBeam(point(along, sag(along)), point(next, sag(next)), 3.4, paint)
    addBeam(point(along, DECK), point(along, sag(along)), 1.2, paint)
  }
}
