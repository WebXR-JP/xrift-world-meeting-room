import { BoxGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ACCENTS, COLORS } from '../../constants'
import type { Part } from '../../geometry'
import { pick, type Random } from '../../random'
import { createBlade } from '../Plant/foliage'

/** マス目の内のり */
interface Space {
  width: number
  height: number
  depth: number
}

/** 物の原点は、マス目の床の真ん中で、+z が手前 */
export type CreateItem = (space: Space, random: Random) => Part[]

/** 本の背。ほとんどを落ち着いた色にして、差し色をたまに混ぜる */
const SPINES = [
  '#e6e1d6',
  '#d5cfc2',
  '#c9c4b9',
  '#f0ece2',
  '#3a3d42',
  '#54585d',
  '#8a8d8c',
  '#b8b2a4',
  '#2c3f5c',
  '#8d9b8b',
  ACCENTS.rust,
  ACCENTS.mustard,
  ACCENTS.teal,
]
const CERAMICS = ['#ece8df', '#f3f0e9', '#2b2d30', '#9aa79a', '#b56e4c', '#c9bfae']

/** 本。棚に入れると見えない、下と奥の面は作らない */
const createBook = (thickness: number, height: number, depth: number) => {
  const geometry = new BoxGeometry(thickness, height, depth)
  const indices = Array.from(geometry.getIndex()?.array ?? [])
  // 面は 6 つずつ、右・左・上・下・手前・奥の順に並ぶ
  geometry.setIndex([...indices.slice(0, 18), ...indices.slice(24, 30)])
  return geometry
}

/** 立てた本。左右どちらかに寄せて、残りは空ける */
const createBooks: CreateItem = ({ width, height }, random) => {
  const parts: Part[] = []
  const side = random() < 0.5 ? -1 : 1
  const length = Math.min(width - 0.06, 0.16 + random() * 0.3)
  let used = 0
  while (used < length) {
    const thickness = 0.016 + random() * 0.026
    const bookHeight = Math.min(height - 0.04, 0.2 + random() * 0.09)
    const depth = 0.14 + random() * 0.05
    parts.push({
      geometry: createBook(thickness - 0.0015, bookHeight, depth),
      color: pick(random, SPINES),
      position: [
        side * (width / 2 - 0.02 - used - thickness / 2),
        bookHeight / 2,
        0.06 - depth / 2 + 0.06,
      ],
    })
    used += thickness
  }
  return parts
}

/** 寝かせて積んだ本 */
const createStack: CreateItem = (_, random) => {
  const count = 2 + Math.floor(random() * 3)
  return Array.from({ length: count }, (_, index): Part => {
    const thickness = 0.026
    return {
      geometry: new BoxGeometry(0.27 - index * 0.018, thickness - 0.002, 0.2 - index * 0.01),
      color: pick(random, SPINES),
      position: [0, thickness * (index + 0.5), 0],
      rotation: [0, (random() - 0.5) * 0.25, 0],
    }
  })
}

const VASES = [
  [0.045, 0.075, 0.08, 0.05, 0.026, 0.034],
  [0.05, 0.055, 0.052, 0.046, 0.04, 0.042],
  [0.03, 0.09, 0.1, 0.075, 0.03, 0.026],
  [0.06, 0.07, 0.05, 0.028, 0.024, 0.03],
]

/** 花びん */
const createVase: CreateItem = ({ height }, random) => {
  const radii = pick(random, VASES)
  const tall = Math.min(height - 0.05, 0.15 + random() * 0.14)
  const scale = 0.85 + random() * 0.35
  return [
    {
      geometry: new LatheGeometry(
        [
          new Vector2(0, 0),
          ...radii.map((radius, index) => new Vector2(radius * scale, (index / 5) * tall)),
        ],
        10,
      ),
      color: pick(random, CERAMICS),
    },
  ]
}

const createVases: CreateItem = (space, random) =>
  [-0.11, 0.09].flatMap((x) =>
    createVase(space, random).map((part): Part => ({ ...part, position: [x, 0, x * 0.4] })),
  )

/** 浅い鉢 */
const createBowl: CreateItem = (_, random) => [
  {
    geometry: new LatheGeometry(
      [0.05, 0.1, 0.128, 0.134, 0.124, 0.09, 0].map(
        (radius, index) => new Vector2(radius, [0, 0.016, 0.055, 0.082, 0.08, 0.03, 0.02][index]),
      ),
      12,
    ),
    color: pick(random, CERAMICS),
  },
]

/** 額 */
const createFrame: CreateItem = ({ height }, random) => {
  const tall = Math.min(height - 0.05, 0.29)
  return [
    {
      geometry: new BoxGeometry(tall * 0.74, tall, 0.014),
      color: pick(random, [COLORS.frame, COLORS.walnut]),
      position: [0, tall / 2, -0.06],
      rotation: [-0.14, 0, 0],
    },
    {
      geometry: new BoxGeometry(tall * 0.68, tall * 0.94, 0.004),
      color: '#efece4',
      position: [0, tall / 2, -0.05],
      rotation: [-0.14, 0, 0],
    },
    {
      geometry: new BoxGeometry(tall * 0.34, tall * 0.42, 0.004),
      color: pick(random, [ACCENTS.rust, ACCENTS.teal, ACCENTS.mustard, '#3a3d42']),
      position: [0, tall * 0.52, -0.047],
      rotation: [-0.14, 0, 0],
    },
  ]
}

/** 収納箱 */
const createCrate: CreateItem = ({ width, height }, random) => {
  const size = Math.min(width - 0.06, 0.3)
  const tall = Math.min(height - 0.08, 0.2)
  return [
    {
      geometry: new BoxGeometry(size, tall, 0.26),
      color: pick(random, ['#b9b2a3', '#3a3d42', '#8d9b8b']),
      position: [0, tall / 2, 0],
    },
    {
      geometry: new BoxGeometry(0.07, 0.03, 0.006),
      color: '#e9e5db',
      position: [0, tall * 0.62, 0.132],
    },
  ]
}

/** こぼれるように茂る、小さな鉢 */
const createPot: CreateItem = (_, random) => [
  {
    geometry: new CylinderGeometry(0.062, 0.048, 0.1, 10),
    color: pick(random, CERAMICS),
    position: [0, 0.05, 0],
  },
  ...Array.from({ length: 11 }, (_, index) =>
    createBlade(
      {
        position: [0, 0.09, 0],
        angle: index * 2.4,
        tilt: 0.25 + (index / 11) * 1.05,
        size: 0.15 + random() * 0.07,
      },
      random,
    ),
  ),
]

/** VR のゴーグル */
const createHeadset: CreateItem = (_, random) => {
  const body = pick(random, ['#eceae5', '#2b2d30'])
  return [
    {
      geometry: new RoundedBoxGeometry(0.2, 0.11, 0.085, 1, 0.03),
      color: body,
      position: [0, 0.055, 0.03],
    },
    {
      geometry: new RoundedBoxGeometry(0.175, 0.085, 0.02, 1, 0.009),
      color: '#101214',
      position: [0, 0.055, 0.068],
    },
    {
      geometry: new BoxGeometry(0.17, 0.03, 0.09),
      color: '#54585d',
      position: [0, 0.055, -0.045],
    },
  ]
}

/** 石の置物 */
const createStone: CreateItem = (_, random) => [
  {
    geometry: new SphereGeometry(0.075, 12, 7).scale(1, 0.82, 0.9),
    color: pick(random, ['#d9d4c8', '#3a3d42', '#b9a88c']),
    position: [0, 0.06, 0],
  },
]

/** 出てくる割合の分だけ並べる */
export const NARROW_ITEMS: readonly CreateItem[] = [
  createVase,
  createBooks,
  createPot,
  createStack,
  createFrame,
  createBooks,
  createBowl,
  createVase,
  createStone,
  createHeadset,
]
export const WIDE_ITEMS: readonly CreateItem[] = [
  createBooks,
  createVases,
  createCrate,
  createBooks,
  createPot,
  createStack,
  createFrame,
]
