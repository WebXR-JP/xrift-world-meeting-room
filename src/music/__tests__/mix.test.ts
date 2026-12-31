import { describe, expect, it } from 'vitest'
import { BOOTHS } from '../../booths'
import { LOBBY, MEETING_ROOMS, OFFICE_ROOM, STAGE_ROOM, type VoiceArea } from '../../rooms'
import { getFilePosition, getMusicVolume, LOOP, MUSIC_VOLUME } from '../mix'

const inArea = (area: VoiceArea) => ({ ...LOBBY, area })

describe('getFilePosition', () => {
  it('鳴らし始めは、くり返す範囲の頭', () => {
    expect(getFilePosition(0)).toBe(LOOP.start)
  })

  it('ひと回りすると頭に戻り、範囲の外へは出ない', () => {
    const seconds = LOOP.end - LOOP.start
    expect(getFilePosition(seconds)).toBeCloseTo(LOOP.start)
    expect(getFilePosition(seconds * 3 + 40)).toBeCloseTo(LOOP.start + 40)
    expect(getFilePosition(seconds - 0.001)).toBeLessThan(LOOP.end)
  })
})

describe('getMusicVolume', () => {
  it('部屋の外と執務室とボックス席で流れる', () => {
    expect(getMusicVolume(LOBBY)).toBe(MUSIC_VOLUME)
    for (const area of [OFFICE_ROOM, BOOTHS[0]])
      expect(getMusicVolume(inArea(area))).toBe(MUSIC_VOLUME)
  })

  it('会議室と発表ステージでは流れない', () => {
    for (const area of [...MEETING_ROOMS, STAGE_ROOM]) expect(getMusicVolume(inArea(area))).toBe(0)
  })
})
