import {
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, TOWER } from '../../constants'
import { mergeParts } from '../../geometry'
import { at } from '../../polar'
import { type Spot, TABLE } from './tables'

/** 丸机の真上のランプ */
const LAMP = { radius: 0.46, height: 0.5, bottom: 2.2, pleats: 36 } as const

/** ひだを付けた布の、丸い大きなランプ。ひだの奥ほど暗くする */
const createShade = () => {
  const profile = [
    [0.05, 0.02],
    [0.5, 0],
    [0.82, 0.1],
    [0.98, 0.3],
    [1, 0.5],
    [0.95, 0.72],
    [0.76, 0.92],
    [0.42, 1],
    [0.05, 1],
  ].map(([radius, y]) => new Vector2(radius * LAMP.radius, y * LAMP.height))
  const geometry = new LatheGeometry(profile, LAMP.pleats * 2)
  const position = geometry.getAttribute('position')
  const colors: number[] = []
  // 1 本おきに引っ込めて、ひだにする
  for (let i = 0; i < position.count; i++) {
    const isValley = Math.floor(i / profile.length) % 2 === 1
    const depth = isValley ? 0.955 : 1
    position.setX(i, position.getX(i) * depth)
    position.setZ(i, position.getZ(i) * depth)
    // 中の電球に近い真ん中を明るくする
    const glow = 1 - Math.abs(position.getY(i) / LAMP.height - 0.45) * 0.5
    const [r, g, b] = [1, 0.9, 0.74].map((value) => value * glow * (isValley ? 0.72 : 1))
    colors.push(r, g, b)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

export const LAMP_SHADE = createShade()
export const getLampPosition = ({ angle, distance }: Spot) => at(distance, angle, LAMP.bottom)

export const createLampCords = (spots: readonly Spot[]) =>
  mergeParts(
    spots.map(({ angle, distance }) => {
      const top = LAMP.bottom + LAMP.height
      return {
        geometry: new CylinderGeometry(0.006, 0.006, TOWER.height - top, 6),
        color: COLORS.frame,
        position: at(distance, angle, (top + TOWER.height) / 2),
      }
    }),
  )

/** ランプの真下の、床と机の上に落ちる光。床の光は、じゅうたんのすぐ上に重ねる */
const POOLS = [
  { size: 4.4, y: 0.018 },
  { size: 1, y: TABLE.height + 0.003 },
] as const
export const createLampPools = (spots: readonly Spot[]) =>
  mergeGeometries(
    spots.flatMap(({ angle, distance }) =>
      POOLS.map(({ size, y }) => {
        const pool = new PlaneGeometry(size, size)
          .rotateX(-Math.PI / 2)
          .translate(...at(distance, angle, y))
        // にじむ模様は uv1 で位置を決める
        return pool.setAttribute('uv1', pool.getAttribute('uv'))
      }),
    ),
  )
