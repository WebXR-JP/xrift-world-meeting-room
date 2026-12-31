import { useInstanceState } from '@xrift/world-components'
import { useCallback, useEffect, useRef } from 'react'
import type { Room } from '../rooms'
import type { RoomVoice } from './useRoomVoice'

interface SwitchState {
  isOn: boolean
}

const OFF: SwitchState = { isOn: false }

/**
 * 部屋の入口のロックとマジックミラー。どちらも全員で共有する。
 *
 * ロックは中からしか外せないので、だれもいなくなった部屋に残ると二度と入れなくなる。
 * そのため、中に人がいる間だけ効かせ、空の部屋に残った分は次に入った人の端末が片付ける
 * （最後の人が切断したときは、だれも片付けられずに残る）
 */
export const useRoomControls = (room: Room, { myPlace, hearings }: RoomVoice) => {
  const [lock, setLock] = useInstanceState<SwitchState>(`room-${room.id}-lock`, OFF)
  const [mirror, setMirror] = useInstanceState<SwitchState>(`room-${room.id}-mirror`, OFF)

  const isInside = myPlace.area?.id === room.id
  const otherCount = hearings.filter(({ place }) => place.area?.id === room.id).length
  const headcount = otherCount + (isInside ? 1 : 0)
  const isLocked = lock.isOn && headcount > 0
  const isMirrored = mirror.isOn

  const wasInsideRef = useRef(isInside)
  useEffect(() => {
    if (wasInsideRef.current === isInside) return
    wasInsideRef.current = isInside
    // 自分が最後に出たか、空の部屋に最初に入った
    if (lock.isOn && otherCount === 0) setLock(OFF)
  }, [isInside, otherCount, lock.isOn, setLock])

  const toggleLock = useCallback(() => setLock({ isOn: !isLocked }), [isLocked, setLock])
  const toggleMirror = useCallback(() => setMirror({ isOn: !isMirrored }), [isMirrored, setMirror])

  return { isInside, headcount, isLocked, isMirrored, toggleLock, toggleMirror }
}
