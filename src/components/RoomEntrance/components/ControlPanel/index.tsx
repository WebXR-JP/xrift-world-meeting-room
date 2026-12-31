import { TOWER } from '../../../../constants'
import { MATERIALS } from '../../../../materials'
import type { Room } from '../../../../rooms'
import { WallMount } from '../../../WallMount'
import { createPlate, getSwitchText, KEY_SIZE, PanelKey } from '../../../PanelKey'

const PLATE = createPlate([0.42, 0.25, 0.016], 0.007)
const KEY_X = KEY_SIZE / 2 + 0.013
/** 操作する人の前でドアが開かないよう、入り口から離す */
const DISTANCE = TOWER.front + 2.45
const HEIGHT = 1.3

interface Props {
  room: Room
  /** ガラスごしに外から押されないよう、部屋の中にいる人だけが使える */
  isEnabled: boolean
  isLocked: boolean
  isMirrored: boolean
  onToggleLock: () => void
  onToggleMirror: () => void
}

/** 入り口を入ってすぐの壁に付けた、入口のロックとマジックミラーのスイッチ */
export const ControlPanel = ({
  room,
  isEnabled,
  isLocked,
  isMirrored,
  onToggleLock,
  onToggleMirror,
}: Props) => {
  const { side } = room.entrance
  const wall = side > 0 ? room.to : room.from

  return (
    <WallMount angle={wall} side={side > 0 ? -1 : 1} distance={DISTANCE}>
      <mesh geometry={PLATE} material={MATERIALS.painted} position={[0, HEIGHT, 0.008]} />
      <group position={[0, HEIGHT + 0.01, 0.017]}>
        <PanelKey
          id={`room-${room.id}-lock`}
          x={-KEY_X}
          icon="lock"
          label="Lock"
          interactionText={getSwitchText('入口のロック', isLocked)}
          isOn={isLocked}
          isEnabled={isEnabled}
          onToggle={onToggleLock}
        />
        <PanelKey
          id={`room-${room.id}-mirror`}
          x={KEY_X}
          icon="eye"
          label="Mirror"
          interactionText={getSwitchText('マジックミラー', isMirrored)}
          isOn={isMirrored}
          isEnabled={isEnabled}
          onToggle={onToggleMirror}
        />
      </group>
    </WallMount>
  )
}
