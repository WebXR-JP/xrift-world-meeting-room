import { useEffect, useMemo } from 'react'
import { TOWER } from '../../../../constants'
import { getFront } from '../../../../fronts'
import { MATERIALS } from '../../../../materials'
import { at, turnTo } from '../../../../polar'
import type { Room } from '../../../../rooms'
import { KEEP_SEPARATE } from '../../../StaticBatch'
import { createSign } from './geometry'

const FACE_RADIUS = TOWER.front - TOWER.wallThickness / 2 - 0.014
/** となりの部屋の番号とくっついて見えないよう、ドアの側へ寄せる */
const SHIFT = 0.012

interface Props {
  room: Room
  /** いまこの部屋にいる人数（自分も含む） */
  headcount: number
  isLocked: boolean
}

/** ドアの横の細い壁に貼る番号と名前。下の光の色で、空き・使用中・ロック中が分かる */
export const DoorSign = ({ room, headcount, isLocked }: Props) => {
  const { pier } = getFront(room)
  const angle = (pier.from + pier.to) / 2
  const sign = useMemo(() => createSign(room, headcount, isLocked), [room, headcount, isLocked])
  useEffect(
    () => () => {
      sign.letters.dispose()
      sign.line.dispose()
    },
    [sign],
  )

  return (
    <group position={at(FACE_RADIUS, angle)} rotation={turnTo(angle)} userData={KEEP_SEPARATE}>
      <group position={[-room.entrance.side * SHIFT, -0.4, 0]} scale={1.25}>
        <mesh geometry={sign.letters} material={MATERIALS.sign} />
        <mesh geometry={sign.line} material={MATERIALS.light} />
      </group>
    </group>
  )
}
