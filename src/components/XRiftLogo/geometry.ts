import { BufferAttribute, BufferGeometry, ExtrudeGeometry } from 'three'
import { mergeParts } from '../../geometry'
import { LOGO_COLOR, LOGOS } from './paths'
import { parsePath } from './utils'

/** 配られている色だけを使う。暗い背景には白、明るい背景には紫 */
const COLORS = { purple: LOGO_COLOR, white: '#ffffff' } as const

export type LogoType = keyof typeof LOGOS
export type LogoColor = keyof typeof COLORS

/** 高さ 1 にそろえる。奥行きは使う側の大きさによらず薄く見えるよう、高さの 1 割にする */
const createShape = (type: LogoType) => {
  const { width, height, paths } = LOGOS[type]
  return new ExtrudeGeometry(paths.map(parsePath), {
    depth: height * 0.1,
    bevelEnabled: false,
    curveSegments: 6,
  })
    .translate(-width / 2, height / 2, 0)
    .scale(1 / height, 1 / height, 1 / height)
}

/** 押し出した形から、正面（0）か側面（1）だけを抜き出す */
const pick = (shape: ExtrudeGeometry, part: 0 | 1) => {
  const ranges = shape.groups.filter(({ materialIndex }) => materialIndex === part)
  const picked = new BufferGeometry()
  for (const name of ['position', 'normal']) {
    const { array } = shape.getAttribute(name)
    const values = ranges.flatMap(({ start, count }) =>
      Array.from(array.slice(start * 3, (start + count) * 3)),
    )
    picked.setAttribute(name, new BufferAttribute(new Float32Array(values), 3))
  }
  return picked
}

const createLogo = (type: LogoType, color: LogoColor) => {
  const shape = createShape(type)
  const [face, side] = ([0, 1] as const).map((part) =>
    mergeParts([{ geometry: pick(shape, part), color: COLORS[color] }], { isPlain: true }),
  )
  return { face, side }
}

const logos = new Map<string, ReturnType<typeof createLogo>>()
export const getLogo = (type: LogoType, color: LogoColor) => {
  const key = `${type}-${color}`
  const logo = logos.get(key) ?? createLogo(type, color)
  logos.set(key, logo)
  return logo
}
