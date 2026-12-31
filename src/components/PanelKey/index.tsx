import { Interactable } from '@xrift/world-components'
import { MATERIALS } from '../../materials'
import { Nearby } from '../Nearby'
import { KEEP_SEPARATE } from '../StaticBatch'
import { getFace, KEY_DEPTH, KEY_SIZE, type KeyLook, LINES } from './geometry'

export { createPlate, KEY_SIZE } from './geometry'

interface Props extends KeyLook {
  id: string
  x: number
  /** 狙ったときに出る案内 */
  interactionText: string
  isEnabled: boolean
  onToggle: () => void
}

export const getSwitchText = (name: string, isOn: boolean) =>
  `${name}を${isOn ? 'オフ' : 'オン'}にする`

/** 図記号が光るボタン。オンの間は面ごと明るくする */
export const PanelKey = ({
  id,
  x,
  icon,
  label,
  interactionText,
  isOn,
  isEnabled,
  onToggle,
}: Props) => (
  <group position={[x, 0, 0]} userData={KEEP_SEPARATE}>
    <Interactable
      id={id}
      onInteract={onToggle}
      enabled={isEnabled}
      interactionText={interactionText}
    >
      {/* 狙うための形。見た目は下の 1 つにまとめてある */}
      <mesh position={[0, 0, KEY_DEPTH / 2]} visible={false}>
        <boxGeometry args={[KEY_SIZE, KEY_SIZE, KEY_DEPTH]} />
      </mesh>
    </Interactable>
    <Nearby>
      <mesh geometry={getFace({ icon, label, isOn })} material={MATERIALS.sign} />
      <mesh geometry={LINES[isOn ? 'on' : 'off']} material={MATERIALS.light} />
    </Nearby>
  </group>
)
