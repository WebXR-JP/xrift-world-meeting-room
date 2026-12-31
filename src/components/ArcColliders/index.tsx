import { CuboidCollider } from '@react-three/rapier'
import { at, degrees, turnTo } from '../../polar'

/** 弧の当たり判定。短く区切った箱を並べる */
const PIECE = degrees(6)

export interface ColliderArc {
  inner: number
  outer: number
  from: number
  to: number
  bottom: number
  top: number
}

const split = ({ inner, outer, from, to, bottom, top }: ColliderArc) => {
  const count = Math.ceil((to - from) / PIECE)
  const arc = (to - from) / count
  return Array.from({ length: count }, (_, index) => {
    const angle = from + (index + 0.5) * arc
    return {
      key: `${angle},${inner},${bottom}`,
      angle,
      position: at((inner + outer) / 2, angle, (bottom + top) / 2),
      args: [outer * Math.tan(arc / 2), (top - bottom) / 2, (outer - inner) / 2] as [
        number,
        number,
        number,
      ],
    }
  })
}

interface Props {
  arcs: readonly ColliderArc[]
}

/** RigidBody の中に置く */
export const ArcColliders = ({ arcs }: Props) =>
  arcs
    .flatMap(split)
    .map(({ key, angle, position, args }) => (
      <CuboidCollider
        key={key}
        position={position}
        rotation={turnTo(angle)}
        args={args}
        friction={0}
        restitution={0}
      />
    ))
