import { SIGNALS } from '../../constants'

export const BOARD_WIDTH = 2.3
export const BOARD_HEIGHT = 1.3
export const PADDING = 0.13
export const ROW_HEIGHT = 0.128
/** 一度に出せる人数。超えた分は「ほか N 人」とまとめる */
export const MAX_ROWS = 6

export const BOARD_COLORS = {
  background: '#14161a',
  text: '#eceae4',
  subText: '#8b9097',
  line: '#2c3036',
  audible: SIGNALS.free,
  silent: '#e58b73',
  distance: '#cfcabd',
} as const
