import { BoxGeometry, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Texture } from 'three'
import { describe, expect, it } from 'vitest'
import { createBatch } from '../batch'
import { createContacts, createLightPool, mergeParts } from '../geometry'

const PAINTED = new MeshStandardMaterial({ vertexColors: true })
const BOX = mergeParts([{ geometry: new BoxGeometry(1, 1, 1), color: '#ff0000' }])
const move = (x: number) => new Matrix4().makeTranslation(x, 0, 0)

describe('createBatch', () => {
  it('置いた所のまま 1 つにまとめる', () => {
    const { geometry } = createBatch(
      [{ geometry: BOX }, { geometry: BOX, matrix: move(5) }],
      PAINTED,
    )
    geometry.computeBoundingBox()
    expect(geometry.getAttribute('position').count).toBe(48)
    expect(geometry.index?.count).toBe(72)
    expect(geometry.boundingBox?.min.x).toBeCloseTo(-0.5)
    expect(geometry.boundingBox?.max.x).toBeCloseTo(5.5)
    expect(geometry.getAttribute('color').getX(30)).toBeCloseTo(1)
    expect(geometry.getAttribute('color').getY(30)).toBeCloseTo(0)
  })

  it('回した物は、面の向きも回す', () => {
    const matrix = new Matrix4().makeRotationY(Math.PI / 2)
    const { geometry } = createBatch([{ geometry: BOX, matrix }], PAINTED)
    const normal = geometry.getAttribute('normal')
    const source = BOX.getAttribute('normal')
    for (let i = 0; i < normal.count; i++) {
      expect(normal.getX(i)).toBeCloseTo(source.getZ(i), 1)
      expect(normal.getZ(i)).toBeCloseTo(-source.getX(i), 1)
    }
  })

  it('影を落とす物を先頭に集める', () => {
    const { geometry, shadowCount } = createBatch(
      [{ geometry: BOX }, { geometry: BOX, matrix: move(5), castsShadow: true }],
      PAINTED,
    )
    expect(shadowCount).toBe(36)
    expect(geometry.getAttribute('position').getX(geometry.index?.getX(0) ?? 0)).toBeGreaterThan(4)
  })

  it('素材が使わない値は持たない', () => {
    const plain = createBatch([{ geometry: BOX }], new MeshBasicMaterial({ vertexColors: true }))
    expect(Object.keys(plain.geometry.attributes).sort()).toEqual(['color', 'position'])
    const patterned = createBatch(
      [{ geometry: BOX }],
      new MeshBasicMaterial({ map: new Texture() }),
    )
    expect(Object.keys(patterned.geometry.attributes).sort()).toEqual(['position', 'uv'])
  })

  it('uv1 で位置を決める模様には、uv1 を渡す', () => {
    const halo = new Texture()
    halo.channel = 1
    const pool = createLightPool([2, 1], 0)
    const { geometry } = createBatch([{ geometry: pool }], new MeshBasicMaterial({ map: halo }))
    expect(Object.keys(geometry.attributes).sort()).toEqual(['position', 'uv1'])
    const uv = pool.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) {
      expect(geometry.getAttribute('uv1').getX(i)).toBeCloseTo(uv.getX(i))
    }
  })

  it('陰の濃さ（色の透け具合）を残す', () => {
    const contacts = createContacts([{ center: [0, 0], size: [1, 1] }], 0)
    const { geometry } = createBatch(
      [{ geometry: contacts }],
      new MeshBasicMaterial({ vertexColors: true, transparent: true }),
    )
    const before = contacts.getAttribute('color')
    const after = geometry.getAttribute('color')
    for (let i = 0; i < after.count; i++) expect(after.getW(i)).toBeCloseTo(before.getW(i))
  })
})
