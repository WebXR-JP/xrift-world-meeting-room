import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TOWER, WALLS } from '../../constants'
import { at } from '../../polar'
import { CORE_SECTORS, WAINSCOT } from './walls'

const { core, front, glazing, height, wallThickness } = TOWER

type Vector = [number, number, number]

/** 照明から離れるほど暗くなる光。reach の所でちょうど消える */
const FALLOFF = [0, 0.08, 0.2, 0.36, 0.58, 1].map((distance) => ({
  distance,
  level: Math.exp(-distance * 3.4) * (1 - distance),
}))

interface Wash {
  /** 壁に沿った床の上の線 */
  line: Vector[]
  /** 照明の高さと、光の届く長さ。上へ照らすなら正 */
  y: number
  reach: number
  color: string
}

/** 壁の面のすぐ前に重ねる、光の帯 */
const createWash = ({ line, y, reach, color }: Wash) => {
  const { r, g, b } = new Color(color)
  const positions = line.flatMap(([x, , z]) =>
    FALLOFF.flatMap(({ distance }) => [x, y + distance * reach, z]),
  )
  const colors = line.flatMap(() =>
    FALLOFF.flatMap(({ level }) => [r * level, g * level, b * level]),
  )
  const rows = FALLOFF.length
  const indices = line.slice(1).flatMap((_, column) =>
    FALLOFF.slice(1).flatMap((_, row) => {
      const [a, c] = [column * rows + row, (column + 1) * rows + row]
      const corners = [a, c, c + 1, a, c + 1, a + 1]
      return reach > 0 ? corners : corners.reverse()
    }),
  )
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  return geometry
}

const GAP = 0.008

/** 円い壁に沿った線。右から左へたどると、外を向いた面になる */
const arcLine = (radius: number, from: number, to: number): Vector[] => {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 0.05))
  return Array.from({ length: steps + 1 }, (_, index) =>
    at(radius, from + ((to - from) * index) / steps),
  )
}

/** 部屋を分ける壁の、片側の面に沿った線 */
const wallLine = (angle: number, side: 1 | -1): Vector[] => {
  const [x, , z] = at(wallThickness / 2 + GAP, angle + (side * Math.PI) / 2)
  const ends = [front + 0.05, glazing - 0.42].map((distance): Vector => {
    const [endX, , endZ] = at(distance, angle)
    return [endX + x, 0, endZ + z]
  })
  return side > 0 ? ends : ends.reverse()
}

const WARM = '#ffcf96'
const SOFT = '#ffe6c8'

/** 壁を上や下から撫でる光。のっぺりした広い壁に、明るさの流れを付ける */
export const WALL_WASH = mergeGeometries(
  [
    // 受付を囲む壁。腰壁の上に仕込んだ照明が、上へ照らす
    ...CORE_SECTORS.map(({ from, to }) => ({
      line: arcLine(core + GAP, to, from),
      y: WAINSCOT.top + 0.014,
      reach: 2.1,
      color: '#b98a58',
    })),
    ...(
      [
        [WALLS.officeStart, -1, SOFT, 0.35],
        [WALLS.officeStart, 1, WARM, 0.35],
        [WALLS.meetingStart, -1, WARM, 0.35],
        [WALLS.meetingStart, 1, SOFT, 0.35],
        [WALLS.stageStart, -1, WARM, 0.35],
        [WALLS.stageStart, 1, WARM, 0.3],
        [WALLS.stageEnd, 1, WARM, 0.35],
        [WALLS.officeEnd, -1, WARM, 0.35],
        [WALLS.officeEnd, 1, SOFT, 0.35],
      ] as const
    ).map(([angle, side, color, level]) => ({
      line: wallLine(angle, side),
      y: height,
      reach: -2.4,
      color: `#${new Color(color).multiplyScalar(level).getHexString()}`,
    })),
  ].map(createWash),
)
