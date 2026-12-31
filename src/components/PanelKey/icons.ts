import { Path, Shape, ShapeGeometry } from 'three'

/** 高さがおよそ 1 の、平らな図記号 */
const createLock = () => {
  const body = new Shape()
    .moveTo(-0.36, -0.45)
    .lineTo(0.36, -0.45)
    .lineTo(0.36, 0.1)
    .lineTo(-0.36, 0.1)
    .lineTo(-0.36, -0.45)
  body.holes.push(new Path().absarc(0, -0.17, 0.08, 0, Math.PI * 2))
  const shackle = new Shape()
    .moveTo(0.26, 0.14)
    .lineTo(0.26, 0.24)
    .absarc(0, 0.24, 0.26, 0, Math.PI, false)
    .lineTo(-0.26, 0.14)
    .lineTo(-0.16, 0.14)
    .lineTo(-0.16, 0.24)
    .absarc(0, 0.24, 0.16, Math.PI, 0, true)
    .lineTo(0.16, 0.14)
  return new ShapeGeometry([body, shackle], 10)
}

/** 目。向こう側から見えるかどうか */
const createEye = () => {
  const lid = new Shape()
    .moveTo(-0.55, 0)
    .quadraticCurveTo(0, 0.62, 0.55, 0)
    .quadraticCurveTo(0, -0.62, -0.55, 0)
  lid.holes.push(
    new Path()
      .moveTo(-0.42, 0)
      .quadraticCurveTo(0, 0.46, 0.42, 0)
      .quadraticCurveTo(0, -0.46, -0.42, 0),
  )
  return new ShapeGeometry([lid, new Shape().absarc(0, 0, 0.14, 0, Math.PI * 2, false)], 12)
}

/** 話している人。頭と肩と、口もとから出る 2 本の弧 */
const createVoice = () => {
  const head = new Shape().absarc(-0.2, 0.22, 0.2, 0, Math.PI * 2, false)
  const shoulders = new Shape()
    .moveTo(-0.56, -0.45)
    .lineTo(0.16, -0.45)
    .lineTo(0.16, -0.36)
    .quadraticCurveTo(0.14, -0.08, -0.2, -0.08)
    .quadraticCurveTo(-0.54, -0.08, -0.56, -0.36)
    .lineTo(-0.56, -0.45)
  const waves = [0.34, 0.54].map((radius) =>
    new Shape()
      .absarc(-0.06, 0.2, radius + 0.04, -0.65, 0.65, false)
      .absarc(-0.06, 0.2, radius - 0.04, 0.65, -0.65, true),
  )
  return new ShapeGeometry([head, shoulders, ...waves], 12)
}

/** 三日月。大きな円から、右上へずらした円を欠く */
const createMoon = () => {
  const [radius, shift] = [0.5, 0.3]
  // 2 つの円が交わる向き
  const half = Math.acos(shift / 2 / radius)
  const tilt = Math.PI / 5
  const [x, y] = [Math.cos(tilt) * shift, Math.sin(tilt) * shift]
  const moon = new Shape()
    .absarc(0, 0, radius, tilt + half, tilt - half, false)
    .absarc(x, y, radius, tilt - Math.PI + half, tilt + Math.PI - half, true)
  return new ShapeGeometry(moon, 24)
}

export const ICONS = {
  lock: createLock(),
  eye: createEye(),
  voice: createVoice(),
  moon: createMoon(),
} as const
