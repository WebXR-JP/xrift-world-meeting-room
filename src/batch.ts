import {
  BufferAttribute,
  BufferGeometry,
  type Material,
  Matrix3,
  type Matrix4,
  MeshStandardMaterial,
  Texture,
  Vector3,
} from 'three'

export interface BatchItem {
  geometry: BufferGeometry
  /** 置いた所と向き。省くと、形をそのままの位置で使う */
  matrix?: Matrix4
  castsShadow?: boolean
}

export interface Batch {
  geometry: BufferGeometry
  /** 影を落とす分の長さ。影を落とす物を先頭に集めてあるので、頭からここまでを描けば足りる */
  shadowCount: number
}

type Create = (count: number) => BufferAttribute

/** 形の持つ値の型。mergeParts とそろえて、メモリを抑える */
const ATTRIBUTES: Record<string, Create> = {
  position: (count) => new BufferAttribute(new Float32Array(count * 3), 3),
  normal: (count) => new BufferAttribute(new Int8Array(count * 4), 4, true),
  color: (count) => new BufferAttribute(new Uint8Array(count * 4).fill(255), 4, true),
  uv: (count) => new BufferAttribute(new Float32Array(count * 2), 2),
  uv1: (count) => new BufferAttribute(new Uint16Array(count * 2), 2, true),
}

/** 模様ごとに、位置を決める値（uv か uv1）が違う */
const getMapAttributes = (material: Material) =>
  ['map', 'alphaMap', 'aoMap'].flatMap((key) => {
    const map: unknown = material[key as never]
    if (!(map instanceof Texture)) return []
    return map.channel ? `uv${map.channel}` : 'uv'
  })

/** 素材が使う値だけを選ぶ。使わない値まで写すと、その分メモリが増える */
const getAttributeNames = (material: Material) =>
  new Set([
    'position',
    ...(material instanceof MeshStandardMaterial ? ['normal'] : []),
    ...(material.vertexColors ? ['color'] : []),
    ...getMapAttributes(material),
  ])

const point = new Vector3()
const normalMatrix = new Matrix3()

const moveVectors = (name: string, attribute: BufferAttribute, start: number, item: BatchItem) => {
  const { geometry, matrix } = item
  if (!matrix) return
  normalMatrix.getNormalMatrix(matrix)
  const end = start + geometry.getAttribute('position').count
  for (let i = start; i < end; i++) {
    point.fromBufferAttribute(attribute, i)
    if (name === 'position') point.applyMatrix4(matrix)
    else point.applyMatrix3(normalMatrix).normalize()
    attribute.setXYZ(i, point.x, point.y, point.z)
  }
}

/** 同じ素材の物を、置いた所のまま 1 つの形にまとめる。何個あっても 1 回で描ける */
export const createBatch = (items: readonly BatchItem[], material: Material): Batch => {
  const ordered = [...items].sort((a, b) => Number(!!b.castsShadow) - Number(!!a.castsShadow))
  const count = ordered.reduce((sum, item) => sum + item.geometry.getAttribute('position').count, 0)
  const geometry = new BufferGeometry()

  for (const name of getAttributeNames(material)) {
    const attribute = ATTRIBUTES[name](count)
    let start = 0
    for (const item of ordered) {
      const source = item.geometry.getAttribute(name)
      const size = Math.min(source?.itemSize ?? 0, attribute.itemSize)
      for (let i = 0; i < (source?.count ?? 0); i++) {
        for (let component = 0; component < size; component++) {
          attribute.setComponent(start + i, component, source.getComponent(i, component))
        }
      }
      if (name === 'position' || name === 'normal') moveVectors(name, attribute, start, item)
      start += item.geometry.getAttribute('position').count
    }
    geometry.setAttribute(name, attribute)
  }

  const indices: number[] = []
  let shadowCount = 0
  let start = 0
  for (const { geometry: source, castsShadow } of ordered) {
    const { index } = source
    const vertices = source.getAttribute('position').count
    for (let i = 0; i < (index?.count ?? vertices); i++) {
      indices.push(start + (index ? index.getX(i) : i))
    }
    start += vertices
    if (castsShadow) shadowCount = indices.length
  }
  // setIndex に配列を渡すと、頂点の数に合わせて小さい型を選んでくれる
  geometry.setIndex(indices)
  return { geometry, shadowCount }
}
