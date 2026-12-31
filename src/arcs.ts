import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector3 } from 'three'
import { TOWER } from './constants'
import { degrees } from './polar'

/** 弧を区切る細かさ。床と壁の継ぎ目がずれないよう、どの弧も同じ目盛りで割る */
const STEP = degrees(2.5)
/** フロア全体にかける陰の模様が覆う、中心からの距離 */
export const SHADE_REACH = TOWER.glazing + 1

type Vector = [number, number, number]
type Uv = [number, number]

interface Quad {
  corners: [Vector, Vector, Vector, Vector]
  normals: [Vector, Vector, Vector, Vector]
  uvs: [Uv, Uv, Uv, Uv]
  /** 陰の模様の位置 */
  shades: [Uv, Uv, Uv, Uv]
}

const edge1 = new Vector3()
const edge2 = new Vector3()

const isFlipped = ([a, b, c]: Quad['corners'], [normal]: Quad['normals']) => {
  edge1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  edge2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
  return edge1.cross(edge2).dot(new Vector3(...normal)) < 0
}

const createFromQuads = (quads: Quad[]) => {
  const geometry = new BufferGeometry()
  const set = (name: string, values: number[], size: number) =>
    geometry.setAttribute(name, new Float32BufferAttribute(values, size))
  set(
    'position',
    quads.flatMap(({ corners }) => corners.flat()),
    3,
  )
  set(
    'normal',
    quads.flatMap(({ normals }) => normals.flat()),
    3,
  )
  set(
    'uv',
    quads.flatMap(({ uvs }) => uvs.flat()),
    2,
  )
  set(
    'uv1',
    quads.flatMap(({ shades }) => shades.flat()),
    2,
  )
  geometry.setIndex(
    quads.flatMap(({ corners, normals }, index) =>
      (isFlipped(corners, normals) ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(
        (corner) => index * 4 + corner,
      ),
    ),
  )
  return geometry
}

const UP: Vector = [0, 1, 0]
const DOWN: Vector = [0, -1, 0]

const outward = (angle: number): Vector => [Math.sin(angle), 0, -Math.cos(angle)]
const inward = (angle: number): Vector => [-Math.sin(angle), 0, Math.cos(angle)]
const clockwise = (angle: number, sign: number): Vector => [
  Math.cos(angle) * sign,
  0,
  Math.sin(angle) * sign,
]
const point = (radius: number, angle: number, y: number): Vector => [
  Math.sin(angle) * radius,
  y,
  -Math.cos(angle) * radius,
]
/** 床の上の位置を、フロア全体にかける陰の模様の位置にする */
export const toFloorShade = ({ x, z }: { x: number; z: number }): Uv => [
  x / (SHADE_REACH * 2) + 0.5,
  z / (SHADE_REACH * 2) + 0.5,
]

/** 両端はそのまま、間は共通の目盛りで区切る */
const splitArc = (from: number, to: number, step = STEP): [number, number][] => {
  const inner: number[] = []
  for (let k = Math.ceil(from / step + 1e-6); k * step < to - 1e-6; k++) inner.push(k * step)
  const angles = [from, ...inner, to]
  return angles.slice(1).map((angle, index) => [angles[index], angle])
}

interface FlatArc {
  inner: number
  outer: number
  from: number
  to: number
  y: number
  tileSize?: number
  /** 天井のように下を向ける */
  isFacingDown?: boolean
  /** 模様を真ん中から放射状に張る。角度の間隔と、奥行きの間隔 */
  radialTile?: { angle: number; depth: number }
}

const flatQuad = (
  { inner, outer, y, tileSize = 1, isFacingDown, radialTile }: Omit<FlatArc, 'from' | 'to'>,
  [a, b]: [number, number],
): Quad => {
  const corners: Quad['corners'] = [
    point(inner, a, y),
    point(outer, a, y),
    point(outer, b, y),
    point(inner, b, y),
  ]
  const normal = isFacingDown ? DOWN : UP
  return {
    corners,
    normals: [normal, normal, normal, normal],
    uvs: radialTile
      ? ([
          [a, inner],
          [a, outer],
          [b, outer],
          [b, inner],
        ].map(([angle, radius]) => [
          angle / radialTile.angle,
          radius / radialTile.depth,
        ]) as Quad['uvs'])
      : (corners.map(([x, , z]): Uv => [x / tileSize, z / tileSize]) as Quad['uvs']),
    shades: corners.map(([x, , z]) => toFloorShade({ x, z })) as Quad['shades'],
  }
}

/** 床や天井に使う、扇形の面 */
export const createFlatArc = ({ from, to, ...flat }: FlatArc) =>
  createFromQuads(splitArc(from, to).map((arc) => flatQuad(flat, arc)))

interface ArcBox {
  inner: number
  outer: number
  from: number
  to: number
  bottom: number
  top: number
  tileSize?: number
  step?: number
  /** 上と下の面の模様を、弧に沿わせて張る。角度の間隔と、奥行きの間隔 */
  radialTile?: FlatArc['radialTile']
}

/** 弧に沿って曲がった箱。壁・窓の枠・棚板・ドアに使う。模様が伸びないよう uv は実寸に合わせる */
export const createArcBox = ({
  inner,
  outer,
  from,
  to,
  bottom,
  top,
  tileSize = 1,
  step,
  radialTile,
}: ArcBox) => {
  const curved = (radius: number, isOutside: boolean, [a, b]: [number, number]): Quad => {
    const normalAt = isOutside ? outward : inward
    const ratio = (angle: number) => (angle - from) / (to - from)
    const u = (angle: number) => (angle * radius) / tileSize
    return {
      corners: [
        point(radius, a, bottom),
        point(radius, b, bottom),
        point(radius, b, top),
        point(radius, a, top),
      ],
      normals: [normalAt(a), normalAt(b), normalAt(b), normalAt(a)],
      uvs: [
        [u(a), bottom / tileSize],
        [u(b), bottom / tileSize],
        [u(b), top / tileSize],
        [u(a), top / tileSize],
      ],
      shades: [
        [ratio(a), 0],
        [ratio(b), 0],
        [ratio(b), 1],
        [ratio(a), 1],
      ],
    }
  }
  const cap = (angle: number, sign: number): Quad => {
    const normal = clockwise(angle, sign)
    return {
      corners: [
        point(inner, angle, bottom),
        point(outer, angle, bottom),
        point(outer, angle, top),
        point(inner, angle, top),
      ],
      normals: [normal, normal, normal, normal],
      uvs: [
        [inner / tileSize, bottom / tileSize],
        [outer / tileSize, bottom / tileSize],
        [outer / tileSize, top / tileSize],
        [inner / tileSize, top / tileSize],
      ],
      shades: [
        [0.5, 0],
        [0.5, 0],
        [0.5, 1],
        [0.5, 1],
      ],
    }
  }
  return createFromQuads([
    ...splitArc(from, to, step).flatMap((arc) => [
      curved(outer, true, arc),
      curved(inner, false, arc),
      flatQuad({ inner, outer, y: top, tileSize, radialTile }, arc),
      flatQuad({ inner, outer, y: bottom, tileSize, radialTile, isFacingDown: true }, arc),
    ]),
    cap(from, -1),
    cap(to, 1),
  ])
}

interface CurvedPanel {
  radius: number
  from: number
  to: number
  bottom: number
  top: number
  tileSize?: number
  isFacingOut?: boolean
}

/** 弧に沿って曲がった、厚みのない面。uv1 は面いっぱいの位置 */
export const createCurvedPanel = ({
  radius,
  from,
  to,
  bottom,
  top,
  tileSize = 1,
  isFacingOut = false,
}: CurvedPanel) =>
  createFromQuads(
    splitArc(from, to).map(([a, b]): Quad => {
      const normalAt = isFacingOut ? outward : inward
      const ratio = (angle: number) => (angle - from) / (to - from)
      return {
        corners: [
          point(radius, a, bottom),
          point(radius, b, bottom),
          point(radius, b, top),
          point(radius, a, top),
        ],
        normals: [normalAt(a), normalAt(b), normalAt(b), normalAt(a)],
        uvs: [
          [(a * radius) / tileSize, bottom / tileSize],
          [(b * radius) / tileSize, bottom / tileSize],
          [(b * radius) / tileSize, top / tileSize],
          [(a * radius) / tileSize, top / tileSize],
        ],
        shades: [
          [ratio(a), 0],
          [ratio(b), 0],
          [ratio(b), 1],
          [ratio(a), 1],
        ],
      }
    }),
  )

interface RoundedArc {
  inner: number
  outer: number
  from: number
  to: number
  bottom: number
  top: number
  /** 角の丸み */
  bevel: number
}

/** 角を丸めた、弧に沿った帯。ソファや丸いベンチの座面に使う */
export const createRoundedArc = ({ inner, outer, from, to, bottom, top, bevel }: RoundedArc) => {
  // 押し出す前の図は右が 0 度の反時計回りなので、奥が 0 度の時計回りに直す
  const start = from - Math.PI / 2
  const end = to - Math.PI / 2
  // 角を丸めた分だけ外へ太るので、あらかじめ内側に描く
  const sideGap = bevel / inner
  const shape = new Shape()
    .absarc(0, 0, outer - bevel, start + sideGap, end - sideGap, false)
    .absarc(0, 0, inner + bevel, end - sideGap, start + sideGap, true)
  return new ExtrudeGeometry(shape, {
    depth: top - bottom - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: Math.max(4, Math.ceil((to - from) / degrees(4))),
  })
    .rotateX(Math.PI / 2)
    .translate(0, top - bevel, 0)
}
