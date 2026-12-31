import { useInstanceState } from '@xrift/world-components'
import { useCallback } from 'react'

interface SwitchState {
  isOn: boolean
}

const ON: SwitchState = { isOn: true }

/**
 * マイクを持っていない客席の人の声も、部屋の全員に届けるか。オフの間は、壇上にもとなりの席にも届かない。
 * 壇上のだれが切り替えても同じになるよう、全員で共有する
 */
export const useAudienceVoice = () => {
  const [{ isOn }, setState] = useInstanceState<SwitchState>('stage-audience-voice', ON)
  const toggleAudience = useCallback(() => setState({ isOn: !isOn }), [isOn, setState])
  return { hearsAudience: isOn, toggleAudience }
}
