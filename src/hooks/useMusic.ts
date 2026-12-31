import { useWorldAudio, useXRift } from '@xrift/world-components'
import { useEffect, useState } from 'react'
import { getMusicVolume } from '../music/mix'
import { createMusicPlayer, type MusicPlayer } from '../music/player'
import type { Place } from '../rooms'

interface Props {
  isNight: boolean
  /** 自分の居場所 */
  place: Place
}

/** BGM を流す。昼と夜で曲が変わり、会議室や発表ステージに入ると消える */
export const useMusic = ({ isNight, place }: Props) => {
  const { baseUrl } = useXRift()
  const { getContext, getDestination } = useWorldAudio()
  const [player, setPlayer] = useState<MusicPlayer | null>(null)
  const volume = getMusicVolume(place)

  useEffect(() => {
    const created = createMusicPlayer({
      context: getContext(),
      destination: getDestination(),
      baseUrl,
    })
    setPlayer(created)
    return created.stop
  }, [baseUrl, getContext, getDestination])

  useEffect(() => {
    player?.play(isNight ? 'night' : 'day')
  }, [player, isNight])

  useEffect(() => {
    player?.setVolume(volume)
  }, [player, volume])
}
