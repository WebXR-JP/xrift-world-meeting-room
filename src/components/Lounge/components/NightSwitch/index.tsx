import { TOWER, WALLS } from '../../../../constants'
import { MATERIALS } from '../../../../materials'
import { createPlate, PanelKey } from '../../../PanelKey'
import { WallMount } from '../../../WallMount'

const PLATE = createPlate([0.235, 0.25, 0.016], 0.007)
/** 廊下から入ってすぐの所 */
const DISTANCE = TOWER.front + 1.5
const HEIGHT = 1.3

interface Props {
  isNight: boolean
  onToggle: () => void
}

/** 窓の外の昼と夜を切り替えるスイッチ。ラウンジの両側の壁に 1 つずつ付ける */
export const NightSwitch = ({ isNight, onToggle }: Props) =>
  (
    [
      ['stageEnd', 1],
      ['officeEnd', -1],
    ] as const
  ).map(([wall, side]) => (
    <WallMount key={wall} angle={WALLS[wall]} side={side} distance={DISTANCE}>
      <mesh geometry={PLATE} material={MATERIALS.painted} position={[0, HEIGHT, 0.008]} />
      <group position={[0, HEIGHT + 0.01, 0.017]}>
        <PanelKey
          id={`night-${wall}`}
          x={0}
          icon="moon"
          label="Night"
          interactionText={isNight ? '昼にする' : '夜にする'}
          isOn={isNight}
          isEnabled
          onToggle={onToggle}
        />
      </group>
    </WallMount>
  ))
