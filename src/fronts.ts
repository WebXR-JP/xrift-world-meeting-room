import { WALLS } from './constants'
import { DOOR_ARC } from './entrance'
import { degrees } from './polar'
import { ROOMS, type Room, type Sector } from './rooms'

/** 廊下に面した、部屋の正面。部屋を分ける壁から順に、細い壁・ドア・ガラスが並ぶ */
export interface Front {
  room: Room
  pier: Sector
  door: Sector
  glass: Sector
}

/**
 * ガラスの面から、どれだけ浮かせて重ねるか。
 * マジックミラーの黒い板をはめても白い線と継ぎ目の金物が見えるよう、板をいちばん奥にする
 */
export const GLASS_LAYERS = { mirror: 0.004, film: 0.007 } as const

const toSector = (a: number, b: number): Sector => ({ from: Math.min(a, b), to: Math.max(a, b) })

/** 壇の横は、映像が見やすいよう壁にする */
export const STAGE_SIDE_WALL: Sector = { from: degrees(105), to: WALLS.stageEnd }

export const getFront = (room: Room): Front => {
  const { angle, side } = room.entrance
  const nearWall = side > 0 ? room.to : room.from
  const farWall = side > 0 ? room.from : room.to
  const glassEnd = room.hasStage ? STAGE_SIDE_WALL.from : farWall
  const nearEdge = angle + (side * DOOR_ARC) / 2
  const farEdge = angle - (side * DOOR_ARC) / 2
  return {
    room,
    pier: toSector(nearWall, nearEdge),
    door: toSector(nearEdge, farEdge),
    glass: toSector(farEdge, glassEnd),
  }
}

export const FRONTS: readonly Front[] = ROOMS.map(getFront)
