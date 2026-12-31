import { BoxGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { createRandom } from '../../random'
import { createBlade, createBroadLeaf } from '../Plant/foliage'

export const BENCH = { radius: 1.7, inner: 0.92, height: 0.42 } as const
const TOP = 0.055
const LEAVES = 210
const SLATS = 110
const GOLDEN_ANGLE = 2.4

/** 角を丸めた、輪の形の座面 */
const createTop = () => {
  const { radius, inner, height } = BENCH
  const round = 0.018
  return new LatheGeometry(
    [
      new Vector2(inner, height - TOP),
      new Vector2(radius - round, height - TOP),
      new Vector2(radius, height - TOP + round),
      new Vector2(radius, height - round),
      new Vector2(radius - round, height),
      new Vector2(inner, height),
    ],
    72,
  )
}

export const BENCH_WOOD = mergeParts(
  Array.from({ length: SLATS }, (_, index): Part => {
    const angle = (index / SLATS) * Math.PI * 2
    const height = BENCH.height - TOP - 0.03
    return {
      geometry: new BoxGeometry(0.058, height, 0.026),
      color: COLORS.maple,
      position: [
        Math.sin(angle) * (BENCH.radius - 0.1),
        0.03 + height / 2,
        Math.cos(angle) * (BENCH.radius - 0.1),
      ],
      rotation: [0, angle, 0],
    }
  }),
)

export const BENCH_BODY = mergeParts(
  [
    { geometry: createTop(), color: '#efece4' },
    {
      geometry: new CylinderGeometry(
        BENCH.radius - 0.125,
        BENCH.radius - 0.125,
        BENCH.height - TOP,
        48,
      ),
      color: COLORS.frame,
      position: [0, (BENCH.height - TOP) / 2, 0],
    },
    // 真ん中の植え込みの縁
    {
      geometry: new LatheGeometry(
        [
          new Vector2(BENCH.inner + 0.025, BENCH.height - 0.01),
          new Vector2(BENCH.inner + 0.025, BENCH.height + 0.07),
          new Vector2(BENCH.inner, BENCH.height + 0.07),
          new Vector2(BENCH.inner, BENCH.height - 0.02),
        ],
        56,
      ),
      color: COLORS.frame,
    },
    {
      geometry: new CylinderGeometry(BENCH.inner, BENCH.inner, 0.01, 40),
      color: '#3b2d22',
      position: [0, BENCH.height + 0.03, 0],
    },
  ],
  { isPlain: true },
)

const random = createRandom(4)

/** 植え込み。奥のロゴを隠さない高さにする */
export const BENCH_GREENS = mergeParts(
  Array.from({ length: LEAVES }, (_, index) => {
    const spread = Math.sqrt(index / LEAVES)
    const angle = index * GOLDEN_ANGLE
    const leaf = {
      position: [
        Math.sin(angle) * spread * (BENCH.inner - 0.08),
        BENCH.height + 0.03,
        Math.cos(angle) * spread * (BENCH.inner - 0.08),
      ] as [number, number, number],
      angle: angle + (random() - 0.5),
      tilt: 0.12 + spread * 0.85 * random(),
      size: 0.3 + random() * 0.2 - spread * 0.08,
    }
    return index % 3
      ? createBlade(leaf, random)
      : createBroadLeaf({ ...leaf, size: leaf.size * 0.7 }, random)
  }),
  { isPlain: true },
)
