import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { CylinderGeometry } from 'three'
import { createArcBox } from '../../../../arcs'
import { COLORS, DOOR, SIGNALS, TOWER } from '../../../../constants'
import { DOOR_ARC, type Entrance } from '../../../../entrance'
import { mergeParts } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { at, turnTo } from '../../../../polar'
import { SURFACES } from '../../../../surfaces'
import { KEEP_SEPARATE } from '../../../StaticBatch'
import { useSlidingDoor } from './hooks'

const { front, wallThickness } = TOWER
/** ガラスの内側を滑らせる */
const LEAF = { inner: front + 0.05, outer: front + 0.092, bottom: 0.008, top: DOOR.height - 0.006 }
/** 取っ手は、閉まる側の端に付ける */
const HANDLE_ANGLE = DOOR_ARC / 2 - 0.13 / front
const HANDLE = { y: 1.08, length: 0.9 } as const

const LEAF_GEOMETRY = mergeParts(
  [
    {
      geometry: createArcBox({
        ...LEAF,
        from: -DOOR_ARC / 2,
        to: DOOR_ARC / 2,
        tileSize: SURFACES.plywood.tileSize,
      }),
      color: COLORS.maple,
    },
  ],
  { shade: 'own' },
)

const createHandle = (side: -1 | 1) => {
  const angle = side * HANDLE_ANGLE
  const bar = LEAF.outer + 0.045
  return mergeParts(
    [
      // 外側は、開けたときにガラスの枠に当たらないよう、平らな金物にする
      {
        geometry: createArcBox({
          inner: LEAF.inner - 0.003,
          outer: LEAF.inner + 0.01,
          from: angle - 0.0022,
          to: angle + 0.0022,
          bottom: HANDLE.y - HANDLE.length / 2,
          top: HANDLE.y + HANDLE.length / 2,
        }),
        color: COLORS.frame,
      },
      {
        geometry: new CylinderGeometry(0.012, 0.012, HANDLE.length, 12),
        color: COLORS.frame,
        position: at(bar, angle, HANDLE.y),
      },
      ...[-1, 1].map((end) => ({
        geometry: new CylinderGeometry(0.008, 0.008, 0.05, 8).rotateX(Math.PI / 2),
        color: COLORS.frame,
        position: at(bar - 0.024, angle, HANDLE.y + end * (HANDLE.length / 2 - 0.06)),
        rotation: turnTo(angle),
      })),
    ],
    { isPlain: true },
  )
}
const HANDLES = { [-1]: createHandle(-1), 1: createHandle(1) }

/** 鍵の状態を示す小さな光。ドアの両面に付ける */
const LAMP = new CylinderGeometry(0.014, 0.014, LEAF.outer - LEAF.inner + 0.01, 16).rotateX(
  Math.PI / 2,
)

interface Props {
  entrance: Entrance
  isLocked: boolean
}

/** 人が近づくと、ガラスに沿って回るように開く引き戸。ロック中は、中から出る人の前でだけ開く */
export const SlidingDoor = ({ entrance, isLocked }: Props) => {
  const { leafRef, isSolid } = useSlidingDoor(entrance, isLocked)
  const { angle, side } = entrance

  return (
    <>
      <group ref={leafRef} rotation={turnTo(angle)} userData={KEEP_SEPARATE}>
        <mesh geometry={LEAF_GEOMETRY} material={MATERIALS.plywood} />
        <mesh geometry={HANDLES[side]} material={MATERIALS.painted} />
        <mesh
          geometry={LAMP}
          position={at((LEAF.inner + LEAF.outer) / 2, side * HANDLE_ANGLE, 1.62)}
        >
          <meshBasicMaterial color={isLocked ? SIGNALS.locked : SIGNALS.free} toneMapped={false} />
        </mesh>
      </group>
      {isSolid && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            position={at(front, angle, DOOR.height / 2)}
            rotation={turnTo(angle)}
            args={[DOOR.width / 2, DOOR.height / 2, wallThickness / 2]}
            friction={0}
            restitution={0}
          />
        </RigidBody>
      )}
    </>
  )
}
