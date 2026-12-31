import { RigidBody } from '@react-three/rapier'
import { MATERIALS } from '../../../../materials'
import { at } from '../../../../polar'
import { ArcColliders } from '../../../ArcColliders'
import { Chair } from '../../../Chair'
import {
  CHAIR_DISTANCE,
  COUNTER,
  COUNTER_CONTACTS,
  COUNTER_ITEMS,
  COUNTER_LAMPS,
  COUNTER_POOLS,
  COUNTER_SCREENS,
  COUNTER_TOP,
  COUNTERS,
  SEAT_ANGLES,
} from './geometry'

/** 歩いて登れない高さにする */
const COLLIDERS = COUNTERS.map((sector) => ({
  ...sector,
  inner: COUNTER.inner,
  outer: COUNTER.outer,
  bottom: 0,
  top: 1.02,
}))
const CHAIR_COLOR = '#a5764f'

/** 窓に向かって、景色を見ながら作業できる席 */
export const WindowCounter = () => (
  <>
    <mesh geometry={COUNTER_TOP} material={MATERIALS.wood} castShadow />
    <mesh geometry={COUNTER_ITEMS} material={MATERIALS.painted} castShadow />
    <mesh geometry={COUNTER_CONTACTS} material={MATERIALS.contact} />
    <mesh geometry={COUNTER_SCREENS} material={MATERIALS.light} />
    <mesh geometry={COUNTER_LAMPS} material={MATERIALS.lampShade} />
    <mesh geometry={COUNTER_POOLS} material={MATERIALS.lampPool} />
    <RigidBody type="fixed" colliders={false}>
      <ArcColliders arcs={COLLIDERS} />
    </RigidBody>
    {SEAT_ANGLES.map((angle, index) => (
      <Chair
        key={angle}
        id={`lounge-window-${index}`}
        position={at(CHAIR_DISTANCE, angle)}
        yaw={-angle}
        color={CHAIR_COLOR}
      />
    ))}
  </>
)
