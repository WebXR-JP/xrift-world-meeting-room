import { ROOM_MIDDLE, TOWER, WALLS, WINDOW_SIDE } from '../../constants'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import { at, degrees } from '../../polar'
import { Credenza } from '../Credenza'
import { HearingBoard } from '../HearingBoard'
import { Plant } from '../Plant'
import { WallMount } from '../WallMount'
import { DeskIsland } from './components/DeskIsland'
import { TaskBoard } from './components/TaskBoard'
import { ISLANDS } from './constants'

const PLANTS = [
  { position: at(WINDOW_SIDE, degrees(-65)), yaw: 0.4 },
  { position: at(WINDOW_SIDE, degrees(-130)), yaw: 2.2 },
  { position: at(TOWER.front + 0.65, degrees(-132)), yaw: 3.7, scale: 0.9 },
]

interface Props {
  roomVoice: RoomVoice
}

/** 執務室。声は部屋の外に漏れず、中でも近くの席の人にだけ届く */
export const OfficeRoom = ({ roomVoice }: Props) => (
  <>
    {ISLANDS.map((angle, index) => (
      <DeskIsland key={angle} index={index} angle={angle} />
    ))}
    {PLANTS.map((plant) => (
      <Plant key={plant.yaw} {...plant} />
    ))}
    <WallMount angle={WALLS.officeEnd} side={1} distance={ROOM_MIDDLE}>
      <TaskBoard position={[0, 1.62, 0.015]} />
      <Credenza />
    </WallMount>
    <WallMount angle={WALLS.officeStart} side={-1} distance={ROOM_MIDDLE + 1.4}>
      <HearingBoard position={[0, 1.62, 0]} roomVoice={roomVoice} />
    </WallMount>
  </>
)
