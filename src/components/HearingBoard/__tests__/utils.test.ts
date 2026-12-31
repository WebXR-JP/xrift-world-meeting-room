import { Color, LinearSRGBColorSpace } from 'three'
import { describe, expect, it } from 'vitest'
import { LOBBY } from '../../../rooms'
import { BOARD_COLORS } from '../constants'
import { getColumns, getHearingLabel } from '../utils'

describe('getHearingLabel', () => {
  it('上書きなし・0・1 を言い分ける', () => {
    expect(getHearingLabel(undefined).text).toBe('距離で変わる')
    expect(getHearingLabel(0).text).toBe('聞こえない')
    expect(getHearingLabel(1).text).toBe('はっきり聞こえる')
  })
})

describe('getColumns', () => {
  const rows = [
    { userId: 'a', name: 'A\nB', place: LOBBY, volume: 1 },
    { userId: 'b', name: '', place: LOBBY, volume: 0 },
  ]

  it('名前に改行や空があっても、1 人 1 行にそろえる', () => {
    const { names, places, labels } = getColumns(rows)
    expect(names).toBe('A B\n ')
    for (const column of [names, places, labels]) expect(column.split('\n')).toHaveLength(2)
  })

  it('色は、その人の行の初めの字から変える', () => {
    const { labels, labelColors } = getColumns(rows)
    const second = labels.indexOf('\n') + 1
    const raw = (color: string) => new Color(color).getHex(LinearSRGBColorSpace)
    expect(labelColors).toEqual({
      0: raw(BOARD_COLORS.audible),
      [second]: raw(BOARD_COLORS.silent),
    })
  })
})
