import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  ExtrudeGeometry,
  LineCurve3,
  Matrix3,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { toFloorShade } from './arcs'
import { TOWER } from './constants'

type Vector = [number, number, number]

/**
 * 模様が箱の大きさで伸び縮みしないよう、uv を実寸に合わせた箱。
 * 箱の面いっぱいの uv は uv1 に残す（隅の陰に使う）
 */
export const createBoxGeometry = ([width, height, depth]: Vector, tileSize: number) => {
  const geometry = new BoxGeometry(width, height, depth)
  const uv = geometry.getAttribute('uv')
  geometry.setAttribute('uv1', uv.clone())
  // BoxGeometry の面は +x -x +y -y +z -z の順で、1 面に 4 頂点ある
  const faces: [number, number][] = [
    [depth, height],
    [depth, height],
    [width, depth],
    [width, depth],
    [width, height],
    [width, height],
  ]
  faces.forEach(([faceWidth, faceHeight], face) => {
    for (let i = face * 4; i < face * 4 + 4; i++) {
      uv.setXY(i, (uv.getX(i) * faceWidth) / tileSize, (uv.getY(i) * faceHeight) / tileSize)
    }
  })
  return geometry
}

/** 角を丸めた、横に寝かせた板。上の面の真ん中が原点。模様が伸びないよう uv を実寸に合わせる */
export const createRoundedSlab = (
  [width, thickness, depth]: Vector,
  radius: number,
  tileSize = 1,
) => {
  const x = width / 2
  const y = depth / 2
  const shape = new Shape()
    .moveTo(-x + radius, -y)
    .lineTo(x - radius, -y)
    .absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false)
    .lineTo(x, y - radius)
    .absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false)
    .lineTo(-x + radius, y)
    .absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false)
    .lineTo(-x, -y + radius)
    .absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false)
  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 14,
  })
  geometry.rotateX(-Math.PI / 2).translate(0, -thickness, 0)
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileSize, uv.getY(i) / tileSize)
  return geometry
}

export interface Part {
  geometry: BufferGeometry
  color: string
  position?: Vector
  rotation?: Vector
  scale?: Vector
  /** 模様の細かさ（横・縦）。形が持つ模様の位置に掛ける */
  uvScale?: readonly [number, number]
  /** 模様をずらす量。同じ形を並べたとき、木目がそろって見えないようにする */
  uvShift?: readonly [number, number]
}

/** 部品の組を、そろえて動かして回す */
export const placeParts = (parts: Part[], position: Vector, rotation: Vector): Part[] => {
  const turn = new Quaternion().setFromEuler(new Euler(...rotation))
  const origin = new Vector3(...position)
  return parts.map(({ position: own = [0, 0, 0], rotation: ownTurn = [0, 0, 0], ...part }) => {
    const { x, y, z } = new Euler().setFromQuaternion(
      turn.clone().multiply(new Quaternion().setFromEuler(new Euler(...ownTurn))),
    )
    return {
      ...part,
      position: new Vector3(...own).applyQuaternion(turn).add(origin).toArray(),
      rotation: [x, y, z],
    }
  })
}

interface MergeOptions {
  /** 模様を張らない素材に使う。模様の位置（uv）を持たない */
  isPlain?: boolean
  /** 陰の模様の位置（uv1）。own は部品が持つ位置、floor は真上から見た位置 */
  shade?: 'own' | 'floor'
  /** 床の高さ。床に近い所ほど暗くして、物が床に置かれているように見せる */
  floorY?: number
  /** 高さごとの明るさ。天井ぎわの照明に照らされた縦格子や柱のように、上ほど明るくする */
  getLight?: (y: number) => number
}

const welded = new WeakMap<BufferGeometry, BufferGeometry>()
/** 同じ頂点を共有した形にする。もう共有しているものは、そのまま返す */
const weld = (geometry: BufferGeometry) => {
  if (geometry.index) return geometry
  const known = welded.get(geometry) ?? mergeVertices(geometry)
  welded.set(geometry, known)
  return known
}

const GROUNDING = { reach: 0.42, darkest: 0.5 } as const
const getGrounding = (height: number) => {
  const ratio = Math.min(1, Math.max(0, height / GROUNDING.reach))
  return GROUNDING.darkest + (1 - GROUNDING.darkest) * ratio * (2 - ratio)
}

/** 天井ぎわの照明に照らされた明るさ。下へ行くほど暗くなる */
export const getTopLight = (y: number) => 0.62 + 0.38 * Math.exp((y - TOWER.height) / 1.3)

/**
 * 部品を色付きで 1 つにまとめる。数が多い物の描画の回数を減らす。
 * 向き・色・陰の位置は小さい型で持ち、メモリを位置だけのときの 2 倍ほどに抑える
 */
export const mergeParts = (
  parts: Part[],
  { isPlain = false, shade, floorY, getLight }: MergeOptions = {},
): BufferGeometry => {
  const pieces = parts.map((part) => ({ ...part, source: weld(part.geometry) }))
  const count = pieces.reduce((sum, { source }) => sum + source.getAttribute('position').count, 0)
  const indexCount = pieces.reduce((sum, { source }) => sum + (source.index?.count ?? 0), 0)
  const positions = new Float32Array(count * 3)
  const normals = new Int8Array(count * 4)
  const colors = new Uint8Array(count * 4)
  const uvs = new Float32Array(isPlain ? 0 : count * 2)
  const shades = new Uint16Array(shade ? count * 2 : 0)
  const indices = count > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount)

  const matrix = new Matrix4()
  const normalMatrix = new Matrix3()
  const point = new Vector3()
  const tone = new Color()
  let start = 0
  let indexAt = 0
  for (const {
    source,
    color,
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    scale = [1, 1, 1],
    uvScale = [1, 1],
    uvShift = [0, 0],
  } of pieces) {
    matrix.compose(
      new Vector3(...position),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...scale),
    )
    normalMatrix.getNormalMatrix(matrix)
    tone.set(color)
    const from = source.getAttribute('position')
    const normal = source.getAttribute('normal')
    const uv = source.getAttribute('uv')
    const uv1 = source.getAttribute('uv1')
    for (let i = 0; i < from.count; i++) {
      const to = start + i
      point.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize()
      normals.set([point.x * 127, point.y * 127, point.z * 127], to * 4)
      point.fromBufferAttribute(from, i).applyMatrix4(matrix)
      positions.set([point.x, point.y, point.z], to * 3)
      const level =
        255 *
        (floorY === undefined ? 1 : getGrounding(point.y - floorY)) *
        (getLight?.(point.y) ?? 1)
      colors.set(
        [Math.round(tone.r * level), Math.round(tone.g * level), Math.round(tone.b * level), 255],
        to * 4,
      )
      if (!isPlain && uv) {
        uvs.set(
          [uv.getX(i) * uvScale[0] + uvShift[0], uv.getY(i) * uvScale[1] + uvShift[1]],
          to * 2,
        )
      }
      if (shade) {
        const [u, v] = shade === 'own' ? [uv1.getX(i), uv1.getY(i)] : toFloorShade(point)
        shades.set([Math.round(u * 65535), Math.round(v * 65535)], to * 2)
      }
    }
    const { index } = source
    if (index) for (let i = 0; i < index.count; i++) indices[indexAt + i] = index.getX(i) + start
    indexAt += index?.count ?? 0
    start += from.count
  }

  const merged = new BufferGeometry()
  merged.setAttribute('position', new BufferAttribute(positions, 3))
  merged.setAttribute('normal', new BufferAttribute(normals, 4, true))
  merged.setAttribute('color', new BufferAttribute(colors, 4, true))
  if (!isPlain) merged.setAttribute('uv', new BufferAttribute(uvs, 2))
  if (shade) merged.setAttribute('uv1', new BufferAttribute(shades, 2, true))
  merged.setIndex(new BufferAttribute(indices, 1))
  return merged
}

export interface BoxItem {
  position: Vector
  size: Vector
  color: string
}

/** 色付きの箱の集まり */
export const createBoxes = (items: readonly BoxItem[]) =>
  mergeParts(
    items.map(({ size, ...item }) => ({ ...item, geometry: new BoxGeometry(...size) })),
    { isPlain: true },
  )

/** 照明の下の、机や床の上に落ちる光。にじむ模様は uv1 で位置を決める */
export const createLightPool = ([width, depth]: readonly [number, number], y: number) => {
  const pool = new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(0, y, 0)
  return pool.setAttribute('uv1', pool.getAttribute('uv'))
}

export interface Contact {
  /** 床や机の上の位置（x・z）と、置いた物の大きさ */
  center: readonly [number, number]
  size: readonly [number, number]
  yaw?: number
  /** カップや鉢のように、底が丸い */
  isRound?: boolean
}

/** 物を置いた所に合わせて、陰も動かして回す。angle は建物の中心から見た、置いた所の角度 */
export const placeContacts = (
  contacts: readonly Contact[],
  [originX, , originZ]: Vector,
  angle: number,
): Contact[] => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return contacts.map(({ center: [x, z], yaw = 0, ...contact }) => ({
    ...contact,
    center: [originX + x * cos - z * sin, originZ + x * sin + z * cos],
    yaw: yaw - angle,
  }))
}

/** 陰がにじむ幅と、いちばん濃い所 */
const CONTACT = { reach: 0.05, darkest: 0.42 } as const
/** 陰のふちを区切る数。四角い物は、角ごとに 3 点を使って外側を丸める */
const CONTACT_POINTS = 12

/** 陰のふちの 1 点。物のふちの位置と、外へにじむ向き */
const getContactPoint = ({ size: [width, depth], isRound }: Contact, index: number) => {
  const corner = Math.floor(index / 3)
  const turn = isRound ? (index / CONTACT_POINTS) * 4 : corner + (index % 3) / 2
  const away = [Math.cos((turn * Math.PI) / 2), Math.sin((turn * Math.PI) / 2)] as const
  const edge = isRound ? away : ([corner % 3 ? -1 : 1, corner < 2 ? 1 : -1] as const)
  return { away, edge: [(edge[0] * width) / 2, (edge[1] * depth) / 2] as const }
}

/** 置いた物のまわりににじむ陰。物のふちがいちばん濃く、外へ向かって消える */
export const createContacts = (
  contacts: readonly Contact[],
  y: number,
  { reach, darkest }: { reach: number; darkest: number } = CONTACT,
) => {
  const count = contacts.length * CONTACT_POINTS * 2
  const positions = new Float32Array(count * 3)
  const colors = new Uint8Array(count * 4)
  const indices: number[] = []
  contacts.forEach((contact, order) => {
    const {
      center: [x, z],
      yaw = 0,
    } = contact
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)]
    // 前の半分は物のふち、後ろの半分は陰の端
    const inner = order * CONTACT_POINTS * 2
    const outer = inner + CONTACT_POINTS
    for (let i = 0; i < CONTACT_POINTS; i++) {
      const { edge, away } = getContactPoint(contact, i)
      for (const [vertex, spread] of [
        [inner + i, 0],
        [outer + i, reach],
      ]) {
        const localX = edge[0] + away[0] * spread
        const localZ = edge[1] + away[1] * spread
        positions.set(
          [x + localX * cos + localZ * sin, y, z - localX * sin + localZ * cos],
          vertex * 3,
        )
        colors[vertex * 4 + 3] = spread ? 0 : darkest * 255
      }
      const next = (i + 1) % CONTACT_POINTS
      indices.push(inner + i, inner + next, outer + next, inner + i, outer + next, outer + i)
      if (i > 0 && i < CONTACT_POINTS - 1) indices.push(inner, inner + i + 1, inner + i)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 4, true))
  geometry.setIndex(indices)
  return geometry
}

/** 2 つの点を結ぶ、細い棒 */
export const createRod = (from: Vector, to: Vector, radius: number, sides = 6) =>
  new TubeGeometry(new LineCurve3(new Vector3(...from), new Vector3(...to)), 1, radius, sides)
