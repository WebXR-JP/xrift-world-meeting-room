import { useRoomControls } from '../../hooks/useRoomControls'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import type { Room } from '../../rooms'
import { ControlPanel } from './components/ControlPanel'
import { DoorSign } from './components/DoorSign'
import { OneWayMirror } from './components/OneWayMirror'
import { SlidingDoor } from './components/SlidingDoor'

interface Props {
  room: Room
  roomVoice: RoomVoice
}

/** 部屋の正面のうち、動くもの。枠とガラスは Tower が建てる */
export const RoomEntrance = ({ room, roomVoice }: Props) => {
  const { isInside, headcount, isLocked, isMirrored, toggleLock, toggleMirror } = useRoomControls(
    room,
    roomVoice,
  )

  return (
    <>
      <SlidingDoor entrance={room.entrance} isLocked={isLocked} />
      <DoorSign room={room} headcount={headcount} isLocked={isLocked} />
      {isMirrored && <OneWayMirror room={room} />}
      <ControlPanel
        room={room}
        isEnabled={isInside}
        isLocked={isLocked}
        isMirrored={isMirrored}
        onToggleLock={toggleLock}
        onToggleMirror={toggleMirror}
      />
    </>
  )
}
