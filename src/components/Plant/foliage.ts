import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { Part } from '../../geometry'
import { pick, type Random } from '../../random'

interface Section {
  along: number
  width: number
}

/** 葉の形。根元からの長さに対する、幅 */
const BROAD_SECTIONS: Section[] = [
  { along: 0, width: 0.04 },
  { along: 0.14, width: 0.33 },
  { along: 0.4, width: 0.5 },
  { along: 0.68, width: 0.4 },
  { along: 0.89, width: 0.17 },
  { along: 1, width: 0 },
]
const BLADE_SECTIONS: Section[] = [
  { along: 0, width: 0.04 },
  { along: 0.3, width: 0.5 },
  { along: 0.65, width: 0.42 },
  { along: 1, width: 0 },
]

/** 真ん中の筋で軽く折れた、先のとがった葉。原点が根元で、+y へ伸びて +z へ反る */
const createLeaf = (sections: Section[], width: number, bend: number, fold: number) => {
  const geometry = new BufferGeometry()
  const vertices = sections.flatMap(({ along, width: ratio }) => {
    const y = along * (1 - bend * 0.35 * along)
    const z = bend * along ** 2
    const half = width * ratio
    return [-half, y, z + half * fold, 0, y, z, half, y, z + half * fold]
  })
  const indices = sections.slice(1).flatMap((_, row) => {
    const a = row * 3
    return [a, a + 1, a + 4, a, a + 4, a + 3, a + 1, a + 2, a + 5, a + 1, a + 5, a + 4]
  })
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute(
    'uv',
    new Float32BufferAttribute(new Array((vertices.length / 3) * 2).fill(0), 2),
  )
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const BROAD = createLeaf(BROAD_SECTIONS, 0.58, 0.45, 0.35)
const BLADE = createLeaf(BLADE_SECTIONS, 0.13, 0.75, 0.5)

interface Leaf {
  position: [number, number, number]
  /** 葉を伸ばす向き（ラジアン） */
  angle: number
  /** 0 で真上、π/2 で真横 */
  tilt: number
  size: number
  color: string
}

const place = (shape: BufferGeometry, { position, angle, tilt, size, color }: Leaf): Part => ({
  geometry: shape.clone().scale(size, size, size).rotateX(tilt).rotateY(angle),
  color,
  position,
})

const BROAD_GREENS = ['#2f4a2d', '#3d5d36', '#4b6e3f', '#5d8049', '#36532f']
const BLADE_GREENS = ['#46663a', '#5b7d45', '#3a5532', '#718f52']

/** 広い葉。木の枝先に付ける */
export const createBroadLeaf = (leaf: Omit<Leaf, 'color'>, random: Random) =>
  place(BROAD, { ...leaf, color: pick(random, BROAD_GREENS) })

/** 細長い葉。植え込みに使う */
export const createBlade = (leaf: Omit<Leaf, 'color'>, random: Random) =>
  place(BLADE, { ...leaf, color: pick(random, BLADE_GREENS) })
