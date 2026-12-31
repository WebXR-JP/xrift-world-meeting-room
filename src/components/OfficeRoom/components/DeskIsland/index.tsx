import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { MATERIALS } from '../../../../materials'
import { at } from '../../../../polar'
import { Chair } from '../../../Chair'
import { DESK, ISLAND_DISTANCE, ISLAND_WIDTH } from '../../constants'
import { createIslandItems, ISLAND_GREENS, ISLAND_POOL } from './items'

const CHAIR_Z = DESK.depth + 0.24

const COLUMNS_X = Array.from(
  { length: DESK.columns },
  (_, column) => (column - (DESK.columns - 1) / 2) * DESK.width,
)
const SEATS = COLUMNS_X.flatMap((x, column) => [
  { id: `front-${column}`, x, z: CHAIR_Z, turn: 0 },
  { id: `back-${column}`, x, z: -CHAIR_Z, turn: Math.PI },
])

/** 椅子の色。ほとんどを黒にして、たまに差し色を混ぜる */
const getChairColor = (index: number) => ['#50545b', '#50545b', '#93a09b'][index % 3]

interface Props {
  index: number
  /** 建物の中心から見た角度 */
  angle: number
}

/** 向かい合わせの机の島。長い辺を、窓の方へ向けて置く */
export const DeskIsland = ({ index, angle }: Props) => {
  const { solids, tops, screens, canopy, contacts } = useMemo(
    () => createIslandItems(index),
    [index],
  )
  const center = at(ISLAND_DISTANCE, angle)
  const yaw = Math.PI / 2 - angle
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)

  return (
    <>
      <group position={center} rotation={[0, yaw, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            position={[0, DESK.height / 2 + 0.15, 0]}
            args={[ISLAND_WIDTH / 2, DESK.height / 2 + 0.15, DESK.depth]}
            friction={0}
            restitution={0}
          />
        </RigidBody>
        <mesh geometry={tops} material={MATERIALS.wood} castShadow />
        <mesh geometry={solids} material={MATERIALS.painted} castShadow />
        <mesh geometry={contacts} material={MATERIALS.contact} />
        <mesh geometry={canopy} material={MATERIALS.painted} />
        <mesh geometry={ISLAND_GREENS} material={MATERIALS.leaf} />
        <mesh geometry={ISLAND_POOL} material={MATERIALS.lampPool} />
        <mesh geometry={screens} material={MATERIALS.light} />
      </group>
      {SEATS.map(({ id, x, z, turn }, seat) => (
        <Chair
          key={id}
          id={`office-${index}-${id}`}
          position={[center[0] + x * cos + z * sin, 0, center[2] - x * sin + z * cos]}
          yaw={yaw + turn}
          color={getChairColor(seat + index)}
          base="swivel"
        />
      ))}
    </>
  )
}
