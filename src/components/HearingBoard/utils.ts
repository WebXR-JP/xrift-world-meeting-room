import { Color, LinearSRGBColorSpace } from 'three'
import type { Hearing } from '../../hooks/useRoomVoice'
import { getPlaceName } from '../../rooms'
import { BOARD_COLORS } from './constants'

export interface HearingLabel {
  text: string
  color: string
}

/** 上書きの値を、ボードに出す言葉にする */
export const getHearingLabel = (volume: number | undefined): HearingLabel => {
  if (volume === undefined) return { text: '距離で変わる', color: BOARD_COLORS.distance }
  if (volume === 0) return { text: '聞こえない', color: BOARD_COLORS.silent }
  return { text: 'はっきり聞こえる', color: BOARD_COLORS.audible }
}

/** 名前の中の改行で、下の人の行がずれないようにする。空の名前でも 1 行分を空ける */
const toLine = (text: string) => text.replace(/\s+/g, ' ').trim() || ' '

/** 途中で変える文字の色は、画面用の変換がされずにそのまま使われる。先に変換しておかないと白っぽくなる */
const toRaw = (color: string) => new Color(color).getHex(LinearSRGBColorSpace)

/** 1 人 1 行の表を、列ごとの文字にまとめる */
export const getColumns = (rows: readonly Hearing[]) => {
  const labels = rows.map(({ volume }) => getHearingLabel(volume))
  const labelColors: Record<number, number> = {}
  let start = 0
  for (const { text, color } of labels) {
    labelColors[start] = toRaw(color)
    // 改行の分も 1 字と数える
    start += text.length + 1
  }
  return {
    names: rows.map(({ name }) => toLine(name)).join('\n'),
    places: rows.map(({ place }) => getPlaceName(place)).join('\n'),
    labels: labels.map(({ text }) => text).join('\n'),
    /** 何文字目から何色にするか */
    labelColors,
  }
}
