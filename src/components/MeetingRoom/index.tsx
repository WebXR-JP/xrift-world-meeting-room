import { RigidBody } from '@react-three/rapier'
import { BoxGeometry, CylinderGeometry } from 'three'
import { ACCENTS, COLORS, ROOM_MIDDLE, TOWER, WALLS, WINDOW_SIDE } from '../../constants'
import { createLightPool, createRoundedSlab, mergeParts, type Part } from '../../geometry'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import { MATERIALS } from '../../materials'
import { at, degrees, turnTo } from '../../polar'
import type { Room } from '../../rooms'
import { Artwork, type PictureName } from '../Artwork'
import { Chair } from '../Chair'
import { Credenza } from '../Credenza'
import { HearingBoard } from '../HearingBoard'
import { Plant } from '../Plant'
import { createScreen, RoomScreen } from '../RoomScreen'
import { SlatWall } from '../SlatWall'
import { SLAT_DEPTH } from '../SlatWall/slats'
import { WallMount } from '../WallMount'
import { BOARD, DISPLAY } from './constants'

const TABLE = { width: 5.6, depth: 1.4, height: 0.72, distance: ROOM_MIDDLE } as const
const CHAIRS_PER_SIDE = 6
const CHAIRS_X = Array.from(
  { length: CHAIRS_PER_SIDE },
  (_, index) => (index - (CHAIRS_PER_SIDE - 1) / 2) * 0.92,
)
const CHAIR_Z = TABLE.depth / 2 + 0.22

const THEMES: Record<string, { table: string; chair: string; pictures: readonly PictureName[] }> = {
  a: { table: COLORS.maple, chair: ACCENTS.cream, pictures: ['sunrise', 'tide'] },
  b: { table: COLORS.walnut, chair: '#565a61', pictures: ['arches', 'orbit'] },
}

const createTable = (color: string) =>
  mergeParts([
    {
      geometry: createRoundedSlab([TABLE.width, 0.035, TABLE.depth], TABLE.depth / 2 - 0.02, 1.2),
      color,
      position: [0, TABLE.height, 0],
    },
    ...[-1, 1].flatMap((side): Part[] => [
      {
        geometry: new CylinderGeometry(0.2, 0.2, TABLE.height - 0.05, 32),
        color: COLORS.frame,
        position: [side * 1.6, (TABLE.height - 0.05) / 2 + 0.01, 0],
      },
      {
        geometry: new CylinderGeometry(0.34, 0.34, 0.015, 36),
        color: COLORS.frame,
        position: [side * 1.6, 0.0075, 0],
      },
    ]),
    // 真ん中のコンセントのふた
    {
      geometry: new BoxGeometry(0.46, 0.012, 0.11),
      color: COLORS.frame,
      position: [0, TABLE.height + 0.004, 0],
    },
  ])
const TABLES: Record<string, ReturnType<typeof createTable>> = {
  a: createTable(THEMES.a.table),
  b: createTable(THEMES.b.table),
}

const LAMP = { length: 4.2, y: 2.3 } as const
const LAMP_BODY = mergeParts(
  [
    {
      geometry: new BoxGeometry(LAMP.length, 0.05, 0.05),
      color: COLORS.frame,
      position: [0, LAMP.y, 0],
    },
    ...[-1, 1].map(
      (side): Part => ({
        geometry: new CylinderGeometry(0.003, 0.003, TOWER.height - LAMP.y, 5),
        color: COLORS.frame,
        position: [side * (LAMP.length / 2 - 0.25), (TOWER.height + LAMP.y) / 2, 0],
      }),
    ),
  ],
  { isPlain: true },
)
const LAMP_LIGHT = mergeParts(
  [
    {
      geometry: new BoxGeometry(LAMP.length - 0.03, 0.012, 0.036),
      color: COLORS.light,
      position: [0, LAMP.y - 0.027, 0],
    },
  ],
  { isPlain: true },
)

/** 机の上に落ちる光。夜だけ見せる。黒いふたには当たらないよう、ふたの上の面より低くする */
const LAMP_POOL = createLightPool([TABLE.width + 0.6, TABLE.depth + 0.5], TABLE.height + 0.007)

/** 間の壁に掛けるディスプレイ */
const SCREEN = createScreen(DISPLAY)

interface Props {
  room: Room
  roomVoice: RoomVoice
}

export const MeetingRoom = ({ room, roomVoice }: Props) => {
  const angle = (room.from + room.to) / 2
  /** 2 つの会議室の間の壁は、どちらの部屋からも画面の壁になる */
  const side = angle > WALLS.middle ? 1 : -1
  const center = at(TABLE.distance, angle)

  const seat = (x: number, z: number) => {
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    return [center[0] + x * cos - z * sin, 0, center[2] + x * sin + z * cos] as const
  }

  return (
    <>
      <group position={center} rotation={turnTo(angle)}>
        <RigidBody type="fixed" colliders="hull" includeInvisible friction={0} restitution={0}>
          <mesh geometry={TABLES[room.id]} material={MATERIALS.wood} castShadow />
        </RigidBody>
        <mesh geometry={LAMP_BODY} material={MATERIALS.painted} />
        <mesh geometry={LAMP_LIGHT} material={MATERIALS.light} />
        <mesh geometry={LAMP_POOL} material={MATERIALS.lampPool} />
      </group>

      {CHAIRS_X.map((x, index) => (
        <group key={x}>
          <Chair
            id={`room-${room.id}-front-${index}`}
            position={seat(x, CHAIR_Z)}
            yaw={-angle}
            color={THEMES[room.id].chair}
          />
          <Chair
            id={`room-${room.id}-back-${index}`}
            position={seat(x, -CHAIR_Z)}
            yaw={Math.PI - angle}
            color={THEMES[room.id].chair}
          />
        </group>
      ))}

      <Plant position={at(WINDOW_SIDE, angle + side * degrees(11.5))} yaw={side} />

      <WallMount angle={WALLS.middle} side={side} distance={ROOM_MIDDLE}>
        <SlatWall />
        <group position={[0, 0, SLAT_DEPTH]}>
          <RoomScreen
            screen={SCREEN}
            id={`meeting-screen-${room.id}`}
            roomId={room.id}
            image="meeting-screen.jpg"
          />
          {/* ディスプレイと同じくらいの幅にする */}
          <Credenza doors={5} />
        </group>
      </WallMount>
      <WallMount angle={WALLS.middle} side={side} distance={BOARD.distance}>
        <HearingBoard position={[0, BOARD.y, 0]} scale={BOARD.scale} roomVoice={roomVoice} />
      </WallMount>
      <WallMount
        angle={side > 0 ? WALLS.stageStart : WALLS.meetingStart}
        side={side > 0 ? -1 : 1}
        distance={TABLE.distance + 0.7}
      >
        {THEMES[room.id].pictures.map((picture, index) => (
          <Artwork key={picture} picture={picture} position={[(index - 0.5) * 1.5, 1.75, 0]} />
        ))}
      </WallMount>
    </>
  )
}
