import { describe, expect, it } from 'vitest'
import { ROWS, TIERS } from '../../components/StageRoom/constants'
import { CORRIDOR_MIDDLE, ROOM_MIDDLE, STAGE, STAGE_FLOOR_Y, WINDOW_SIDE } from '../../constants'
import { fromHall } from '../../hall'
import { at, degrees } from '../../polar'
import { findFloor, isTouching } from '../floor'

const spot = (radius: number, angle: number) => {
  const [x, , z] = at(radius, degrees(angle))
  return { x, z }
}
const hallSpot = (hallX: number, hallZ: number) => {
  const [x, , z] = fromHall(hallX, hallZ)
  return { x, z }
}

describe('findFloor', () => {
  it('受付と廊下はタイル', () => {
    expect(findFloor(spot(5, 180)).kind).toBe('tile')
    for (const angle of [-90, 0, 90, 180]) {
      expect(findFloor(spot(CORRIDOR_MIDDLE, angle)).kind).toBe('tile')
    }
  })

  it('会議室と執務室はじゅうたん', () => {
    for (const angle of [-90, -5, 25])
      expect(findFloor(spot(ROOM_MIDDLE, angle)).kind).toBe('carpet')
  })

  it('ラウンジは、窓に沿ったじゅうたんの上だけ変わる', () => {
    for (const angle of [150, 180, -150]) {
      expect(findFloor(spot(WINDOW_SIDE - 1, angle)).kind).toBe('carpet')
      expect(findFloor(spot(ROOM_MIDDLE - 3, angle)).kind).toBe('tile')
    }
    expect(findFloor(spot(WINDOW_SIDE - 1, 139)).kind).toBe('tile')
  })

  it('ボックス席の区画は、敷物とソファの下だけ変わり、間の通路はタイル', () => {
    expect(findFloor(spot(20, -40)).kind).toBe('carpet')
    for (const angle of [-48, -32]) expect(findFloor(spot(15.5, angle)).kind).toBe('carpet')
    for (const radius of [13.5, 18.6]) expect(findFloor(spot(radius, -40)).kind).toBe('tile')
    for (const angle of [-57, -23]) expect(findFloor(spot(15.5, angle)).kind).toBe('tile')
  })

  it('壇と手前の段は木、客席はじゅうたん', () => {
    expect(findFloor(hallSpot(0, 2)).kind).toBe('wood')
    expect(findFloor(hallSpot(0, STAGE.depth + STAGE.stepDepth / 2)).kind).toBe('wood')
    expect(findFloor(hallSpot(0, STAGE.depth + STAGE.stepDepth + 0.1)).kind).toBe('carpet')
    for (const { x, z } of ROWS) expect(findFloor(hallSpot(x, z)).kind).toBe('carpet')
  })

  it('床の高さは、壇・手前の段・客席の段ごとに変わる', () => {
    expect(findFloor(spot(CORRIDOR_MIDDLE, 90)).height).toBe(0)
    expect(findFloor(hallSpot(0, 2)).height).toBe(STAGE_FLOOR_Y)
    expect(findFloor(hallSpot(0, STAGE.depth + STAGE.stepDepth / 2)).height).toBe(STAGE.stepHeight)
    for (const { x, z, y } of ROWS) expect(findFloor(hallSpot(x, z)).height).toBe(y)
    // いちばん後ろは、入り口から 1 段ずつ上がれるように下がっていく
    expect(findFloor(hallSpot(0, TIERS[0].to - 0.1)).height).toBe(TIERS[0].top)
    expect(findFloor(hallSpot(0, TIERS[0].to + 0.1)).height).toBe(0)
  })
})

describe('isTouching', () => {
  it('段を下りる間は床に着いたまま、跳んでいる間は離れている', () => {
    expect(isTouching({ kind: 'carpet', height: 0 }, 0.25)).toBe(true)
    expect(isTouching({ kind: 'wood', height: STAGE_FLOOR_Y }, STAGE_FLOOR_Y)).toBe(true)
    expect(isTouching({ kind: 'tile', height: 0 }, 0.6)).toBe(false)
  })
})
