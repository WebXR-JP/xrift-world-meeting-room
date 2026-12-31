import { useFrame } from '@react-three/fiber'
import { useUsers } from '@xrift/world-components'
import { useRef, useState } from 'react'
import { type Group, MathUtils } from 'three'
import { DOOR_ARC, type Entrance, isSolidFor, opensFor, toDoorSpot } from '../../../../entrance'

/** 人が離れてから閉まり始めるまでの秒数 */
const CLOSE_DELAY = 0.7
const SLIDE_SPEED = 11

/**
 * 近づいた人の位置から、ドアの開け閉めを決める。
 * 位置はもともと全員に同期されているので、開いているかどうかを別に同期する必要はない
 */
export const useSlidingDoor = (entrance: Entrance, isLocked: boolean) => {
  const { remoteUsers, getMovement, getLocalMovement } = useUsers()
  const leafRef = useRef<Group>(null)
  const closeAtRef = useRef(0)
  const isSolidRef = useRef(true)
  const [isSolid, setIsSolid] = useState(true)

  useFrame(({ clock }, delta) => {
    const leaf = leafRef.current
    if (!leaf) return

    const mySpot = toDoorSpot(entrance, getLocalMovement().position)
    const hasVisitor =
      opensFor(mySpot, isLocked) ||
      remoteUsers.some(({ id }) => {
        const position = getMovement(id)?.position
        return position !== undefined && opensFor(toDoorSpot(entrance, position), isLocked)
      })
    if (hasVisitor) closeAtRef.current = clock.elapsedTime + CLOSE_DELAY
    const isOpen = clock.elapsedTime < closeAtRef.current

    // 部屋を分ける壁と反対の、ガラスの側へ滑らせる
    const target = -entrance.angle + (isOpen ? entrance.side * DOOR_ARC : 0)
    leaf.rotation.y = MathUtils.damp(leaf.rotation.y, target, SLIDE_SPEED, delta)

    const nextIsSolid = isSolidFor(mySpot, { wasSolid: isSolidRef.current, isOpen, isLocked })
    if (nextIsSolid === isSolidRef.current) return
    isSolidRef.current = nextIsSolid
    setIsSolid(nextIsSolid)
  })

  return { leafRef, isSolid }
}
