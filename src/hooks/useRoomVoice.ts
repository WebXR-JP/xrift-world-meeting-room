import { useUsers, useVoiceVolumeOverride } from '@xrift/world-components'
import { useEffect, useRef, useState } from 'react'
import { decideVolume, findPlace, LOBBY, type Place } from '../rooms'

const UPDATE_INTERVAL_MS = 200

export interface Hearing {
  userId: string
  name: string
  place: Place
  /** いま効いている上書きの値。undefined なら上書きなし（距離で変わる） */
  volume: number | undefined
}

export interface RoomVoice {
  myPlace: Place
  hearings: Hearing[]
}

const INITIAL_ROOM_VOICE: RoomVoice = { myPlace: LOBBY, hearings: [] }

interface StageVoice {
  /** 客席用のマイクを持っている人 */
  micHolderId: string | null
  /** マイクを持っていない客席の人の声も、部屋の全員に届けるか */
  hearsAudience: boolean
}

/**
 * 同じ部屋の中での、声の聞こえ方を決める。部屋どうしを分けるのは VoiceZones（useRoomZone）で、違う部屋の声は配られない。
 * 会議室では、席が離れていてもはっきり聞かせる。発表ステージで客席の声をオフにすると、
 * 壇上の人とマイクを持った人の声だけを全員に届ける。執務室では、距離で変わるままにする。
 *
 * setOverride が変えるのは「自分の耳に入る音量」だけで、ほかの人の聞こえ方は変わらない。
 * そのため全員の端末がそれぞれ、相手ごとに「自分と同じ部屋にいるか」「話せる場所にいるか」を見て音量を決める。
 * どこにいるかは、もともと全員に同期されている位置から分かる。
 * 発表ステージのマイクとスイッチは位置から分からないので、別に共有したものを受け取る。
 */
export const useRoomVoice = ({ micHolderId, hearsAudience }: StageVoice): RoomVoice => {
  const users = useUsers()
  const latestRef = useRef({ users, micHolderId, hearsAudience })
  latestRef.current = { users, micHolderId, hearsAudience }
  const { setOverride, clearOverride, clearAll, getOverrides } = useVoiceVolumeOverride()
  const [roomVoice, setRoomVoice] = useState(INITIAL_ROOM_VOICE)

  useEffect(() => {
    let previousKey = ''

    const update = () => {
      const { users, micHolderId, hearsAudience } = latestRef.current
      const { localUser, remoteUsers, getLocalMovement, getMovement } = users
      const isHoldingMic = (userId: string | undefined) =>
        userId !== undefined && userId === micHolderId
      const myPlace = findPlace(getLocalMovement().position, isHoldingMic(localUser?.id))

      const hearings = remoteUsers.map((user): Hearing => {
        const place = findPlace(getMovement(user.id)?.position, isHoldingMic(user.id))
        const volume = decideVolume(myPlace, place, hearsAudience)
        // 呼ぶたびに一覧が作り直されるので、変わったときだけ呼ぶ
        if (volume !== getOverrides().get(user.id)) {
          if (volume === undefined) clearOverride(user.id)
          else setOverride(user.id, volume)
        }
        // 決めた値ではなく、実際に入った値を読み直して見せる
        return {
          userId: user.id,
          name: user.displayName,
          place,
          volume: getOverrides().get(user.id),
        }
      })

      const key = JSON.stringify({ myPlace, hearings })
      if (key === previousKey) return
      previousKey = key
      setRoomVoice({ myPlace, hearings })
    }

    update()
    // useFrame は別のタブを見ている間は止まる。会議中に資料を開いていても
    // 部屋に出入りした人の声が切り替わるよう、タイマーで動かす
    const intervalId = window.setInterval(update, UPDATE_INTERVAL_MS)
    return () => {
      clearInterval(intervalId)
      // 残すと、次に入ったワールドでも上書きが効き続ける
      clearAll()
    }
  }, [setOverride, clearOverride, clearAll, getOverrides])

  return roomVoice
}
