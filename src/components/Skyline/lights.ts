import {
  Color,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
} from 'three'
import type { Point } from './quads'

/** -1 は点いたまま、-2 は芯の無いぼんやりした光。0 以上は、その分だけずらして点滅させる */
const STEADY = -1
const HAZY = -2

interface Light {
  position: Point
  color: string
  /** 光がにじむ範囲の半径（メートル） */
  radius: number
  level?: number
  /** 点滅のずれ。省くと点いたまま */
  phase?: number
  isHazy?: boolean
}

/** 小さな明かりを集めて、1 回で描ける形にまとめる */
export const createLights = () => {
  const spots: number[] = []
  const shades: number[] = []
  const kinds: number[] = []
  const tone = new Color()

  const addLight = ({ position, color, radius, level = 1, phase, isHazy = false }: Light) => {
    tone.set(color).multiplyScalar(level)
    spots.push(...position)
    shades.push(tone.r, tone.g, tone.b)
    kinds.push(radius, phase ?? (isHazy ? HAZY : STEADY))
  }

  const build = () => {
    const geometry = new InstancedBufferGeometry()
    const corners = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    geometry.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(spots), 3))
    geometry.setAttribute('shade', new InstancedBufferAttribute(new Float32Array(shades), 3))
    geometry.setAttribute('kind', new InstancedBufferAttribute(new Float32Array(kinds), 2))
    return geometry
  }

  return { addLight, build }
}

export type Lights = ReturnType<typeof createLights>
