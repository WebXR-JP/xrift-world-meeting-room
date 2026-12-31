import type { ReactNode } from 'react'
import { TOWER } from '../../constants'
import { at, turnTo } from '../../polar'

interface Props {
  /** 部屋を分ける壁の角度 */
  angle: number
  /** 時計回りの側の面なら 1、反対の面なら -1 */
  side: -1 | 1
  /** 建物の中心からの距離 */
  distance: number
  children: ReactNode
}

/** 部屋を分ける壁に物を付ける。中では、壁の面が z = 0、+z が部屋の中、y = 0 が床になる */
export const WallMount = ({ angle, side, distance, children }: Props) => (
  <group position={at(distance, angle)} rotation={turnTo(angle)}>
    <group
      position={[(side * TOWER.wallThickness) / 2, 0, 0]}
      rotation={[0, (side * Math.PI) / 2, 0]}
    >
      {children}
    </group>
  </group>
)
