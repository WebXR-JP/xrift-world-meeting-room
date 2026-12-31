import { CylinderGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ACCENTS, COLORS } from '../../constants'
import { createContacts, mergeParts, type Part } from '../../geometry'
import { at } from '../../polar'

/** 低い丸机 */
export const TABLE = { radius: 0.52, height: 0.42 } as const

/** 机を置く所。建物の中心からの角度と距離 */
export interface Spot {
  angle: number
  distance: number
}

const createTable = ({ angle, distance }: Spot, index: number): Part[] => {
  const [x, , z] = at(distance, angle)
  return [
    {
      geometry: new CylinderGeometry(TABLE.radius, TABLE.radius - 0.012, 0.03, 48),
      color: index % 2 ? COLORS.maple : COLORS.walnut,
      position: [x, TABLE.height - 0.015, z],
    },
    {
      geometry: new CylinderGeometry(0.17, 0.19, TABLE.height - 0.03, 28),
      color: COLORS.frame,
      position: [x, (TABLE.height - 0.03) / 2, z],
    },
    // 本とカップ
    ...['#e6e1d6', ACCENTS.rust, '#3a3d42'].map(
      (color, layer): Part => ({
        geometry: new RoundedBoxGeometry(0.25 - layer * 0.02, 0.022, 0.18, 1, 0.003),
        color,
        position: [x - 0.12, TABLE.height + 0.011 + layer * 0.022, z + 0.12],
        rotation: [0, 0.3 + layer * 0.2 + index, 0],
      }),
    ),
    {
      geometry: new CylinderGeometry(0.038, 0.032, 0.075, 18),
      color: '#ece8df',
      position: [x + 0.19, TABLE.height + 0.0375, z - 0.1],
    },
  ]
}
export const createTables = (spots: readonly Spot[]) => mergeParts(spots.flatMap(createTable))

/** 机の上の本とカップの陰 */
export const createTableContacts = (spots: readonly Spot[]) =>
  createContacts(
    spots.flatMap(({ angle, distance }, index) => {
      const [x, , z] = at(distance, angle)
      return [
        { center: [x - 0.12, z + 0.12] as const, size: [0.25, 0.18] as const, yaw: 0.3 + index },
        { center: [x + 0.19, z - 0.1] as const, size: [0.05, 0.05] as const },
      ]
    }),
    TABLE.height + 0.002,
  )
