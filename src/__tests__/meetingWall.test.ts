import { describe, expect, it } from 'vitest'
import { CLOCKS } from '../clocks'
import { BOARD_HEIGHT, BOARD_WIDTH } from '../components/HearingBoard/constants'
import { BOARD, DISPLAY } from '../components/MeetingRoom/constants'
import { SLAT_TOP, SLAT_WALL_WIDTH } from '../components/SlatWall/slats'
import { ROOM_MIDDLE, TOWER, WALLS } from '../constants'

/** 壁に沿って占める範囲。真ん中も端も、建物の中心からの距離で表す */
const toSpan = (middle: number, width: number) => ({
  start: middle - width / 2,
  end: middle + width / 2,
})

const slats = toSpan(ROOM_MIDDLE, SLAT_WALL_WIDTH)
const display = toSpan(ROOM_MIDDLE, DISPLAY.width + DISPLAY.bar * 2)
const board = toSpan(BOARD.distance, BOARD_WIDTH * BOARD.scale)

/** 2 つの会議室の間の壁に掛けた時計 */
const clocks = CLOCKS.flatMap(({ position: [x, y, z], radius }) => {
  const along = x * Math.sin(WALLS.middle) - z * Math.cos(WALLS.middle)
  const away = Math.abs(x * Math.cos(WALLS.middle) + z * Math.sin(WALLS.middle))
  return along > TOWER.front && away < 0.5
    ? [{ ...toSpan(along, radius * 2), top: y + radius, bottom: y - radius }]
    : []
})

describe('会議室の間の壁', () => {
  it('時計は、表と裏に 1 つずつある', () => {
    expect(clocks).toHaveLength(2)
  })

  it('廊下の側から、ボード・時計・ディスプレイが重ならずに並ぶ', () => {
    for (const clock of clocks) {
      expect(clock.start).toBeGreaterThan(board.end)
      expect(clock.end).toBeLessThan(display.start)
    }
  })

  it('ボードは、廊下のガラスと縦格子の間の、黒い壁からはみ出さない', () => {
    expect(board.start).toBeGreaterThan(TOWER.front)
    expect(board.end).toBeLessThan(slats.start)
    expect(BOARD.y - (BOARD_HEIGHT * BOARD.scale) / 2).toBeGreaterThan(0)
    expect(BOARD.y + (BOARD_HEIGHT * BOARD.scale) / 2).toBeLessThan(TOWER.height)
  })

  it('ディスプレイと時計は、縦格子からはみ出さない', () => {
    const screen = {
      ...display,
      top: DISPLAY.y + DISPLAY.height / 2 + DISPLAY.bar,
      bottom: DISPLAY.y - DISPLAY.height / 2 - DISPLAY.bar,
    }
    for (const item of [screen, ...clocks]) {
      expect(item.start).toBeGreaterThan(slats.start)
      expect(item.end).toBeLessThan(slats.end)
      expect(item.bottom).toBeGreaterThan(0)
      expect(item.top).toBeLessThan(SLAT_TOP)
    }
  })

  it('時計は、ディスプレイの端と縦格子の端の、真ん中にある', () => {
    for (const clock of clocks) {
      const toDisplay = ROOM_MIDDLE - DISPLAY.width / 2 - clock.end
      expect(clock.start - slats.start).toBeCloseTo(toDisplay)
    }
  })
})
