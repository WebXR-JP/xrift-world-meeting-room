import { createRandom, type Random } from '../random'
import type { FloorKind } from './floor'

const SAMPLE_RATE = 44100
const LENGTH = Math.round(SAMPLE_RATE * 0.42)

/** 床の鳴り。板やタイルが、決まった高さで短く響く */
interface Tone {
  hertz: number
  /** 音が約 1/3 になるまでの秒数 */
  decay: number
  gain: number
}

/** 当たりやこすれの雑音。from〜to の高さだけを通す */
interface Noise {
  from: number
  to: number
  attack: number
  decay: number
  gain: number
}

interface Recipe {
  tones: readonly Tone[]
  noises: readonly Noise[]
  /** 靴底がこすれる、細かい粒の音 */
  grain: Noise & { count: number }
  /** 部屋の響き */
  echo: Noise
  /** 床ごとの大きさ */
  loudness: number
}

/**
 * やわらかい靴底で歩いた音。
 * 低い音ばかりにすると太鼓のように聞こえ、小さなスピーカーでは消えてしまうので、中くらいの高さの雑音を主役にする
 */
const RECIPES: Record<FloorKind, Recipe> = {
  // 石のタイル。硬い靴のようにカツカツ鳴らないよう、当たりの角を取り、高い音を抑える
  tile: {
    tones: [{ hertz: 158, decay: 0.016, gain: 0.07 }],
    noises: [
      { from: 130, to: 400, attack: 0.003, decay: 0.017, gain: 0.46 },
      { from: 400, to: 950, attack: 0.0028, decay: 0.012, gain: 0.3 },
      { from: 950, to: 2200, attack: 0.003, decay: 0.007, gain: 0.07 },
    ],
    grain: { from: 700, to: 2800, attack: 0.0012, decay: 0.004, gain: 0.07, count: 30 },
    echo: { from: 250, to: 1300, attack: 0.014, decay: 0.07, gain: 0.02 },
    loudness: 0.32,
  },
  // じゅうたん。こもった音に、毛をこする音が混じる
  carpet: {
    tones: [{ hertz: 128, decay: 0.018, gain: 0.08 }],
    noises: [
      { from: 110, to: 340, attack: 0.004, decay: 0.022, gain: 0.5 },
      { from: 340, to: 900, attack: 0.004, decay: 0.018, gain: 0.26 },
    ],
    grain: { from: 700, to: 2600, attack: 0.0016, decay: 0.006, gain: 0.07, count: 34 },
    echo: { from: 200, to: 900, attack: 0.01, decay: 0.035, gain: 0.012 },
    loudness: 0.6,
  },
  // 木の壇。中が空洞なので、低めの音が少し長く残る
  wood: {
    tones: [
      { hertz: 164, decay: 0.03, gain: 0.12 },
      { hertz: 268, decay: 0.03, gain: 0.16 },
      { hertz: 431, decay: 0.02, gain: 0.12 },
    ],
    noises: [
      { from: 140, to: 420, attack: 0.0018, decay: 0.022, gain: 0.5 },
      { from: 420, to: 1000, attack: 0.0012, decay: 0.012, gain: 0.34 },
      { from: 1000, to: 2800, attack: 0.001, decay: 0.005, gain: 0.12 },
    ],
    grain: { from: 600, to: 3000, attack: 0.0006, decay: 0.003, gain: 0.12, count: 20 },
    echo: { from: 200, to: 1000, attack: 0.012, decay: 0.05, gain: 0.018 },
    loudness: 0.9,
  },
}

/** 決まった高さより上か下だけを通す（2 次のバターワース） */
const createFilter = (kind: 'low' | 'high', hertz: number) => {
  const angle = (2 * Math.PI * hertz) / SAMPLE_RATE
  const alpha = Math.sin(angle) / Math.SQRT2
  const cos = Math.cos(angle)
  const edge = (kind === 'low' ? 1 - cos : 1 + cos) / 2 / (1 + alpha)
  const middle = kind === 'low' ? edge * 2 : edge * -2
  const back1 = (-2 * cos) / (1 + alpha)
  const back2 = (1 - alpha) / (1 + alpha)
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  return (x: number) => {
    const y = edge * x + middle * x1 + edge * x2 - back1 * y1 - back2 * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

const vary = (random: Random, amount: number) => 1 + (random() * 2 - 1) * amount

const addTone = (samples: Float32Array, startSeconds: number, { hertz, decay, gain }: Tone) => {
  const start = Math.round(startSeconds * SAMPLE_RATE)
  for (let index = start; index < samples.length; index++) {
    const seconds = (index - start) / SAMPLE_RATE
    if (seconds > decay * 9) return
    // 出だしをなだらかにして、プチッという音を防ぐ
    const envelope = (1 - Math.exp(-seconds / 0.001)) * Math.exp(-seconds / decay)
    samples[index] += Math.sin(2 * Math.PI * hertz * seconds) * envelope * gain
  }
}

const addNoise = (
  samples: Float32Array,
  startSeconds: number,
  { from, to, attack, decay, gain }: Noise,
  random: Random,
) => {
  const start = Math.round(startSeconds * SAMPLE_RATE)
  const passLow = createFilter('low', to)
  const passHigh = createFilter('high', from)
  // 通す幅が狭いほど小さくなるので、幅によらず同じ大きさにそろえる
  const level = gain * Math.sqrt(SAMPLE_RATE / 2 / (to - from))
  for (let index = start; index < samples.length; index++) {
    const seconds = (index - start) / SAMPLE_RATE
    if (seconds > attack * 6 + decay * 9) return
    const envelope = (1 - Math.exp(-seconds / attack)) * Math.exp(-seconds / decay)
    samples[index] += passHigh(passLow(random() * 2 - 1)) * envelope * level
  }
}

interface Impact {
  seconds: number
  strength: number
  pitch: number
}

/** 足の裏が床に当たる音。かかとと、つま先で 1 回ずつ使う */
const addImpact = (
  samples: Float32Array,
  { seconds, strength, pitch }: Impact,
  { tones, noises }: Recipe,
  random: Random,
) => {
  for (const { hertz, decay, gain } of tones) {
    addTone(samples, seconds, {
      hertz: hertz * pitch * vary(random, 0.06),
      decay: decay * vary(random, 0.2),
      gain: gain * strength * vary(random, 0.3),
    })
  }
  for (const noise of noises) {
    addNoise(
      samples,
      seconds,
      { ...noise, gain: noise.gain * strength * vary(random, 0.25) },
      random,
    )
  }
}

/** かかとからつま先へ体重が移る間の、靴底がこすれる音。大きさも間も不ぞろいな粒にする */
const addGrains = (samples: Float32Array, roll: number, { grain }: Recipe, random: Random) => {
  for (let index = 0; index < grain.count; index++) {
    const seconds = 0.006 + random() * (roll + 0.045)
    const fade = 1 - (seconds / (roll + 0.055)) * 0.6
    addNoise(samples, seconds, { ...grain, gain: grain.gain * fade * random() ** 2.5 }, random)
  }
}

/** 一歩ぶんの音の波形。seed を変えると、同じ床でも少しずつ違う一歩になる */
export const createStepSamples = (kind: FloorKind, seed: number): Float32Array<ArrayBuffer> => {
  const recipe = RECIPES[kind]
  const random = createRandom(seed)
  const samples = new Float32Array(LENGTH)

  const roll = 0.06 * vary(random, 0.2)
  addImpact(samples, { seconds: 0, strength: 1, pitch: 1 }, recipe, random)
  addGrains(samples, roll, recipe, random)
  const push = { seconds: roll, strength: 0.5 * vary(random, 0.25), pitch: 1.16 }
  addImpact(samples, push, recipe, random)
  addNoise(samples, 0.006, recipe.echo, random)

  // どの一歩も同じくらいの大きさに聞こえるよう、当たってからの平均の大きさでそろえる
  const loudLength = Math.round(0.1 * SAMPLE_RATE)
  const energy = samples.subarray(0, loudLength).reduce((sum, value) => sum + value ** 2, 0)
  const scale = (recipe.loudness * 0.12) / Math.sqrt(energy / loudLength)

  const fadeLength = Math.round(0.05 * SAMPLE_RATE)
  for (let index = 0; index < LENGTH; index++) {
    samples[index] *= scale * Math.min(1, (LENGTH - 1 - index) / fadeLength)
  }
  return samples
}

const VARIATIONS = 6

const createStepBuffers = (kind: FloorKind): AudioBuffer[] =>
  Array.from({ length: VARIATIONS }, (_, index) => {
    const samples = createStepSamples(kind, index + 1)
    const buffer = new AudioBuffer({ length: samples.length, sampleRate: SAMPLE_RATE })
    buffer.copyToChannel(samples, 0)
    return buffer
  })

export type StepBuffers = Record<FloorKind, AudioBuffer[]>

export const createAllStepBuffers = (): StepBuffers => ({
  tile: createStepBuffers('tile'),
  carpet: createStepBuffers('carpet'),
  wood: createStepBuffers('wood'),
})
