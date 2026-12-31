import { describe, expect, it } from 'vitest'
import { createStepSamples } from '../sound'

const FLOORS = ['tile', 'carpet', 'wood'] as const
const SEEDS = [1, 2, 3, 4, 5, 6]
const getPeak = (samples: Float32Array) =>
  samples.reduce((peak, v) => Math.max(peak, Math.abs(v)), 0)

describe('createStepSamples', () => {
  it.each(FLOORS)('%s の音は割れず、無音から始まって無音で終わる', (floor) => {
    for (const seed of SEEDS) {
      const samples = createStepSamples(floor, seed)
      expect(samples.every(Number.isFinite)).toBe(true)
      expect(getPeak(samples)).toBeGreaterThan(0.1)
      expect(getPeak(samples)).toBeLessThan(1)
      expect(Math.abs(samples[0])).toBeLessThan(0.01)
      expect(Math.abs(samples[samples.length - 1])).toBeLessThan(0.0001)
    }
  })

  it('いちばん長く歩くタイルを、いちばん静かにする', () => {
    for (const seed of SEEDS) {
      const tile = getPeak(createStepSamples('tile', seed))
      expect(tile).toBeLessThan(getPeak(createStepSamples('carpet', seed)))
      expect(tile).toBeLessThan(getPeak(createStepSamples('wood', seed)))
    }
  })
})
