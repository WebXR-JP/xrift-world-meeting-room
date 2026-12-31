import { describe, expect, it } from 'vitest'
import { getHandAngles } from '../clocks'
import { degrees } from '../polar'

const at = (hours: number, minutes = 0, seconds = 0) =>
  Date.UTC(2026, 11, 31, hours, minutes, seconds)

describe('getHandAngles', () => {
  it('0 時は、どの針も真上を指す', () => {
    expect(getHandAngles(at(0))).toEqual({ hour: 0, minute: 0, second: 0 })
  })

  it('短い針は、分の分だけ先へ進む', () => {
    const { hour, minute } = getHandAngles(at(3, 30))
    expect(hour).toBeCloseTo(degrees(105))
    expect(minute).toBeCloseTo(degrees(180))
  })

  it('午後は、午前と同じ所を指す', () => {
    expect(getHandAngles(at(21, 15, 45))).toEqual(getHandAngles(at(9, 15, 45)))
  })

  it('秒の針は 1 分で 1 周する', () => {
    expect(getHandAngles(at(9, 15, 45)).second).toBeCloseTo(degrees(270))
  })
})
