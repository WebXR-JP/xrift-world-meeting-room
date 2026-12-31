import { RigidBody } from '@react-three/rapier'
import { BoxGeometry } from 'three'
import { COLORS } from '../../../../constants'
import { mergeParts } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { createPlate, getSwitchText, PanelKey } from '../../../PanelKey'
import { XRiftLogo } from '../../../XRiftLogo'

const HEIGHT = 1.05

/** 細い黒い枠に、木の前板をはめた演台 */
const PODIUM = mergeParts([
  {
    geometry: new BoxGeometry(0.56, HEIGHT - 0.03, 0.34),
    color: COLORS.frame,
    position: [0, (HEIGHT - 0.03) / 2, 0],
  },
  {
    geometry: new BoxGeometry(0.5, HEIGHT - 0.12, 0.02),
    color: COLORS.maple,
    position: [0, (HEIGHT - 0.03) / 2, 0.175],
  },
  {
    geometry: new BoxGeometry(0.66, 0.028, 0.46),
    color: COLORS.frame,
    position: [0, HEIGHT - 0.014, -0.02],
  },
])

const PLATE = createPlate([0.21, 0.235, 0.02], 0.008)
/** 立った登壇者が見下ろして押せるよう、天板から起こす角度 */
const PLATE_TILT = -Math.PI / 2 + 0.45

interface Props {
  position: [number, number, number]
  /** 壇上にいる人だけが使える */
  isEnabled: boolean
  hearsAudience: boolean
  onToggleAudience: () => void
}

/** 演台。登壇者は +z の客席を向いて、後ろに立つ。手元に、客席の声のスイッチがある */
export const Podium = ({ position, isEnabled, hearsAudience, onToggleAudience }: Props) => (
  <group position={position}>
    <RigidBody type="fixed" colliders="cuboid" includeInvisible friction={0} restitution={0}>
      <mesh geometry={PODIUM} material={MATERIALS.wood} castShadow />
    </RigidBody>
    <XRiftLogo type="symbol" position={[0, 0.62, 0.186]} height={0.2} />
    <group position={[-0.18, HEIGHT + 0.06, -0.1]} rotation={[0, Math.PI, 0]}>
      <group rotation={[PLATE_TILT, 0, 0]}>
        <mesh geometry={PLATE} material={MATERIALS.painted} />
        <group position={[0, 0.01, 0.011]}>
          <PanelKey
            id="stage-audience-voice"
            x={0}
            icon="voice"
            label="Audience"
            interactionText={getSwitchText('客席の声', hearsAudience)}
            isOn={hearsAudience}
            isEnabled={isEnabled}
            onToggle={onToggleAudience}
          />
        </group>
      </group>
    </group>
  </group>
)
