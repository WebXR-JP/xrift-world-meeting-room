import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry } from 'three'
import { toFloorShade } from '../../arcs'
import { TOWER, WALLS } from '../../constants'
import { fromHall, toHall } from '../../hall'

/** 段の端を、窓ぎわの箱と廊下のガラスの枠にぴったり付ける */
const OUTER = TOWER.glazing - 0.4
const INNER = TOWER.front + 0.04
/** 曲がった壁に沿わせる細かさ */
const STEP = 0.3

const CENTER = toHall({ x: 0, z: 0 })
const WALL_END = toHall({
  x: Math.sin(WALLS.stageEnd) * INNER,
  z: -Math.cos(WALLS.stageEnd) * INNER,
})

const getArcX = (radius: number, z: number) =>
  CENTER.x - Math.sqrt(Math.max(0, radius ** 2 - (z - CENTER.z) ** 2))

/** 部屋を分ける壁の真ん中が、その奥行きのところで通る位置 */
const getWallX = (z: number) =>
  CENTER.x + ((z - CENTER.z) / (WALL_END.z - CENTER.z)) * (WALL_END.x - CENTER.x)

/** 部屋の中の、その奥行きでの左右の端（窓側と廊下側） */
export const getSpan = (z: number, outer = OUTER) => ({
  left: getArcX(outer, z),
  right: z < WALL_END.z ? getWallX(z) : getArcX(INNER, z),
})

type Point = [number, number]

const getOutline = (from: number, to: number): Point[] => {
  const count = Math.ceil((to - from) / STEP)
  const depths = Array.from(
    { length: count + 1 },
    (_, index) => from + ((to - from) * index) / count,
  )
  return [
    ...depths.map((z): Point => [getSpan(z).left, z]),
    ...depths.reverse().map((z): Point => [getSpan(z).right, z]),
  ]
}

interface Platform {
  from: number
  to: number
  bottom: number
  top: number
  tileSize: number
}

const toShade = (x: number, z: number) => {
  const [worldX, , worldZ] = fromHall(x, z)
  return toFloorShade({ x: worldX, z: worldZ })
}

/** 部屋の幅いっぱいに広がる段の、上の面。uv1 は、床にかける陰の模様の位置 */
export const createPlatformTop = ({ from, to, top, tileSize }: Platform) => {
  const shape = new Shape()
  getOutline(from, to).forEach(([x, z], index) => {
    if (index === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  })
  const geometry = new ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, top, 0)
  const position = geometry.getAttribute('position')
  const uvs: number[] = []
  const shades: number[] = []
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)]
    uvs.push(x / tileSize, z / tileSize)
    shades.push(...toShade(x, z))
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('uv1', new Float32BufferAttribute(shades, 2))
  return geometry
}

/** 段のまわりの、立ち上がりの面 */
export const createPlatformSides = ({ from, to, bottom, top, tileSize }: Platform) => {
  const outline = getOutline(from, to)
  const positions: number[] = []
  const uvs: number[] = []
  const shades: number[] = []
  let distance = 0
  outline.forEach(([x, z], index) => {
    const [nextX, nextZ] = outline[(index + 1) % outline.length]
    const end = distance + Math.hypot(nextX - x, nextZ - z)
    positions.push(x, bottom, z, nextX, bottom, nextZ, nextX, top, nextZ)
    positions.push(x, bottom, z, nextX, top, nextZ, x, top, z)
    const [u, nextU, v, nextV] = [distance, end, bottom, top].map((value) => value / tileSize)
    uvs.push(u, v, nextU, v, nextU, nextV, u, v, nextU, nextV, u, nextV)
    const [shade, nextShade] = [toShade(x, z), toShade(nextX, nextZ)]
    shades.push(...[shade, nextShade, nextShade, shade, nextShade, shade].flat())
    distance = end
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('uv1', new Float32BufferAttribute(shades, 2))
  geometry.computeVertexNormals()
  return geometry
}
