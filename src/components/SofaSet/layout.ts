import { at, lookFrom } from '../../polar'
import type { Sector } from '../../rooms'
import { createLampCords, createLampPools, getLampPosition } from './lamps'
import type { PillowColor } from './pillows'
import { createSeatPad, createSofas, SOFA } from './sofa'
import { createTableContacts, createTables, type Spot } from './tables'

/** ソファの前に、丸机と丸椅子を並べる */
export interface SofaLayout {
  id: string
  /** 建物の中心から、ソファの手前の端まで */
  inner: number
  /** 並べるソファ。長さはそろえる */
  sofas: readonly Sector[]
  seatsPerSofa: number
  /** 席に置くクッション。席の番号は、ソファをまたいで数える */
  pillows: Readonly<Record<number, PillowColor>>
  /** 丸机の角度と、その丸椅子の色 */
  tables: readonly { angle: number; stools: readonly [string, string] }[]
}

/** ソファの手前の端から、丸机の真ん中まで */
const TABLE_GAP = 1.3
/** 丸机の真ん中から、丸椅子の真ん中まで */
const STOOL_DISTANCE = 0.98

/** 丸机の、ソファと反対の側に置く丸椅子 */
const createStools = ({ id, tables }: SofaLayout, spots: readonly Spot[]) =>
  spots.flatMap(({ angle, distance }, table) => {
    const center = at(distance, angle)
    return tables[table].stools.map((color, index) => {
      const direction = angle + Math.PI + (index ? 0.62 : -0.62)
      const [x, , z] = at(STOOL_DISTANCE, direction)
      const position: [number, number, number] = [center[0] + x, 0, center[2] + z]
      return {
        id: `${id}-stool-${table}-${index}`,
        position,
        color,
        yaw: lookFrom(position, center),
      }
    })
  })

export const createSofaSet = (layout: SofaLayout) => {
  const { id, inner, sofas, seatsPerSofa, pillows, tables } = layout
  const arc = (sofas[0].to - sofas[0].from) / seatsPerSofa
  const spots = tables.map(({ angle }): Spot => ({ angle, distance: inner - TABLE_GAP }))
  return {
    sofas: sofas.map((sector, sofa) => ({
      collider: { ...sector, inner, outer: inner + SOFA.depth, bottom: 0, top: 1 },
      seats: Array.from({ length: seatsPerSofa }, (_, place) => {
        const index = sofa * seatsPerSofa + place
        const angle = sector.from + (place + 0.5) * arc
        return {
          id: `${id}-sofa-${index}`,
          position: at(inner + SOFA.seat, angle, SOFA.seatHeight),
          // 部屋の真ん中を向いて座る
          yaw: Math.PI - angle,
          pillow: pillows[index],
        }
      }),
    })),
    stools: createStools(layout, spots),
    tables: spots,
    lamps: spots.map(getLampPosition),
    geometries: {
      sofas: createSofas(sofas, inner),
      pad: createSeatPad(arc, inner),
      tables: createTables(spots),
      contacts: createTableContacts(spots),
      cords: createLampCords(spots),
      pools: createLampPools(spots),
    },
  }
}
