import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { Grabbable, type GrabHoldEvent } from '@xrift/world-components'
import { useMemo } from 'react'
import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { COLORS } from '../../../../constants'
import { mergeParts } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { BOARD_COLORS } from '../../../HearingBoard/constants'
import { KEEP_SEPARATE } from '../../../StaticBatch'

/** 頭を手前（+z、持った人の口もと）へ傾ける。スタンドでも客席の方を向く */
const TILT = 0.6
const POLE_HEIGHT = 1.06
/** 支柱の先の筒に、握るところよりこれだけ下を差す */
const CLIP_OFFSET = 0.075

/** マイク。原点が握るところで、+y が頭 */
const MIC = mergeParts(
  [
    {
      geometry: new CylinderGeometry(0.02, 0.014, 0.2, 20),
      color: COLORS.frame,
      position: [0, -0.01, 0],
    },
    {
      geometry: new SphereGeometry(0.036, 20, 14),
      color: '#a9afb6',
      position: [0, 0.128, 0],
      scale: [1, 1.12, 1],
    },
    {
      geometry: new TorusGeometry(0.035, 0.004, 8, 24),
      color: COLORS.frame,
      position: [0, 0.126, 0],
      rotation: [Math.PI / 2, 0, 0],
    },
  ],
  { isPlain: true },
)

const STAND = mergeParts(
  [
    {
      geometry: new CylinderGeometry(0.15, 0.16, 0.025, 32),
      color: COLORS.frame,
      position: [0, 0.0125, 0],
    },
    {
      geometry: new CylinderGeometry(0.011, 0.011, POLE_HEIGHT, 12),
      color: '#7c8289',
      position: [0, POLE_HEIGHT / 2, 0],
    },
    // マイクを差す筒。マイクと同じ角度に傾ける
    {
      geometry: new CylinderGeometry(0.024, 0.021, 0.07, 20),
      color: COLORS.frame,
      position: [0, POLE_HEIGHT, 0],
      rotation: [TILT, 0, 0],
    },
  ],
  { isPlain: true },
)

interface Props {
  position: [number, number, number]
  /** 客席の方へ向ける（ラジアン）。0 で +z を向く */
  yaw: number
  /** 持っている人の声が、部屋に届いている */
  isLive: boolean
  onGrab: (event: GrabHoldEvent) => void
  onRelease: (event: GrabHoldEvent) => void
}

/** 客席用のマイクとスタンド。手に持っている間は、客席の声がオフでも、その人の声が部屋に届く */
export const StageMic = ({ position, yaw, isLive, onGrab, onRelease }: Props) => {
  const [x, y, z] = position
  const transform = useMemo(() => {
    const reach = CLIP_OFFSET * Math.sin(TILT)
    return {
      position: {
        x: x + Math.sin(yaw) * reach,
        y: y + POLE_HEIGHT + CLIP_OFFSET * Math.cos(TILT),
        z: z + Math.cos(yaw) * reach,
      },
      rotation: { x: 0, y: yaw, z: 0 },
    }
  }, [x, y, z, yaw])

  return (
    <>
      <RigidBody type="fixed" colliders={false} position={position} rotation={[0, yaw, 0]}>
        <CylinderCollider args={[POLE_HEIGHT / 2, 0.06]} position={[0, POLE_HEIGHT / 2, 0]} />
        <mesh geometry={STAND} material={MATERIALS.painted} castShadow />
      </RigidBody>
      <Grabbable id="stage-mic" transform={transform} onGrab={onGrab} onRelease={onRelease}>
        <group rotation={[TILT, 0, 0]} userData={KEEP_SEPARATE}>
          <mesh geometry={MIC} material={MATERIALS.painted} />
          <mesh position={[0, 0.072, 0]}>
            <cylinderGeometry args={[0.0215, 0.0205, 0.014, 20]} />
            <meshBasicMaterial color={isLive ? BOARD_COLORS.audible : '#5b6067'} />
          </mesh>
          {/* 席から狙いやすいよう、見えない的を大きめに重ねる */}
          <mesh position={[0, 0.03, 0]} visible={false}>
            <cylinderGeometry args={[0.1, 0.1, 0.4, 8]} />
          </mesh>
        </group>
      </Grabbable>
    </>
  )
}
