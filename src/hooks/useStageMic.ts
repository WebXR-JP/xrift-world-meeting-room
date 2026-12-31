import { type GrabHoldEvent, useInstanceState, useUsers } from '@xrift/world-components'
import { useCallback, useState } from 'react'

type Holding = 'none' | 'mine' | 'other'

interface SharedHolder {
  userId: string | null
}

const NOBODY: SharedHolder = { userId: null }

/**
 * マイクを持っている人。
 * 共有した ID は、持ったまま退室した人のものが残ることがあるので、実際に持たれている間だけ使う
 */
export const resolveHolderId = (
  holding: Holding,
  myId: string | null,
  sharedId: string | null,
): string | null => {
  if (holding === 'none') return null
  return holding === 'mine' ? myId : sharedId
}

/**
 * だれが客席用のマイクを持っているかを、全員で共有する。
 *
 * onGrab / onRelease は全員の画面で呼ばれるが、分かるのは「自分か、ほかの人か」だけで、
 * だれなのかは渡ってこない。そこで、持った本人が自分の ID を共有する
 */
export const useStageMic = () => {
  const { localUser } = useUsers()
  const myId = localUser?.id ?? null
  const [holding, setHolding] = useState<Holding>('none')
  const [shared, setShared] = useInstanceState<SharedHolder>('stage-mic-holder', NOBODY)

  const handleGrab = useCallback(
    ({ isMine }: GrabHoldEvent) => {
      setHolding(isMine ? 'mine' : 'other')
      if (isMine) setShared({ userId: myId })
    },
    [myId, setShared],
  )

  const handleRelease = useCallback(
    ({ isMine }: GrabHoldEvent) => {
      setHolding('none')
      if (isMine) setShared(NOBODY)
    },
    [setShared],
  )

  return { holderId: resolveHolderId(holding, myId, shared.userId), handleGrab, handleRelease }
}
