import { useFrame } from '@react-three/fiber'
import { type ReactNode, useRef } from 'react'
import { type Group, Vector3 } from 'three'

const eye = new Vector3()
const center = new Vector3()

/** これより遠いと、字や図記号が細かすぎて読めない（メートル） */
const READABLE_DISTANCE = 15

interface Props {
  children: ReactNode
}

/** 近くにいるときだけ描く、細かい物 */
export const Nearby = ({ children }: Props) => {
  const ref = useRef<Group>(null)

  useFrame(({ camera }) => {
    if (!ref.current) return
    camera.getWorldPosition(eye)
    ref.current.getWorldPosition(center)
    ref.current.visible = eye.distanceTo(center) < READABLE_DISTANCE
  })

  return <group ref={ref}>{children}</group>
}
