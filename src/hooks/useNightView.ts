import { useInstanceState } from '@xrift/world-components'
import { useCallback } from 'react'

interface NightState {
  isNight: boolean
}

const DAY: NightState = { isNight: false }

/** 窓の外が夜か。同じ景色を見ながら話せるよう、全員で共有する */
export const useNightView = () => {
  const [{ isNight }, setState] = useInstanceState<NightState>('night-view', DAY)
  const toggleNight = useCallback(() => setState({ isNight: !isNight }), [isNight, setState])
  return { isNight, toggleNight }
}
