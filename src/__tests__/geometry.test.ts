import { BoxGeometry, type BufferGeometry, Color, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { toFloorShade } from '../arcs'
import { createShell } from '../components/Chair/shell'
import { TOWER } from '../constants'
import { createContacts, createLightPool, getTopLight, mergeParts } from '../geometry'

const BOX = new BoxGeometry(1, 1, 1)

const getHeights = (geometry: BufferGeometry) => {
  const position = geometry.getAttribute('position')
  return Array.from({ length: position.count }, (_, i) => position.getY(i))
}
const getReds = (geometry: BufferGeometry) => {
  const color = geometry.getAttribute('color')
  return Array.from({ length: color.count }, (_, i) => color.getX(i))
}

describe('mergeParts', () => {
  it('部品の形と位置をそのまま 1 つにまとめる', () => {
    const merged = mergeParts([
      { geometry: BOX, color: '#ffffff' },
      { geometry: BOX, color: '#ffffff', position: [0, 3, 0], scale: [1, 2, 1] },
    ])
    expect(merged.getAttribute('position').count).toBe(BOX.getAttribute('position').count * 2)
    expect(merged.index?.count).toBe((BOX.index?.count ?? 0) * 2)
    expect(Math.min(...getHeights(merged))).toBeCloseTo(-0.5)
    expect(Math.max(...getHeights(merged))).toBeCloseTo(4)
  })

  it('番号は、まとめた後の頂点を指す', () => {
    const merged = mergeParts([
      { geometry: BOX, color: '#ffffff' },
      { geometry: BOX, color: '#ffffff' },
    ])
    const indices = Array.from(merged.index?.array ?? [])
    expect(Math.max(...indices)).toBe(merged.getAttribute('position').count - 1)
  })

  it('小さい型にしても、向きと色が変わらない', () => {
    const color = new Color('#b9b4aa')
    const merged = mergeParts([{ geometry: BOX, color: '#b9b4aa' }])
    const normal = merged.getAttribute('normal')
    const source = BOX.getAttribute('normal')
    for (let i = 0; i < normal.count; i++) {
      expect(normal.getX(i)).toBeCloseTo(source.getX(i), 2)
      expect(normal.getY(i)).toBeCloseTo(source.getY(i), 2)
      expect(normal.getZ(i)).toBeCloseTo(source.getZ(i), 2)
    }
    expect(getReds(merged)[0]).toBeCloseTo(color.r, 2)
  })

  it('模様を張らない素材には、模様の位置を持たせない', () => {
    const plain = mergeParts([{ geometry: BOX, color: '#ffffff' }], { isPlain: true })
    expect(plain.getAttribute('uv')).toBeUndefined()
  })

  it('床に近い所ほど暗くする', () => {
    const merged = mergeParts([{ geometry: BOX, color: '#ffffff', position: [0, 0.5, 0] }], {
      floorY: 0,
    })
    const reds = getReds(merged)
    const heights = getHeights(merged)
    const bottom = reds[heights.findIndex((y) => y < 0.01)]
    const top = reds[heights.findIndex((y) => y > 0.99)]
    expect(bottom).toBeCloseTo(0.5, 1)
    expect(top).toBeCloseTo(1, 1)
  })
})

describe('明るさの図の上の位置', () => {
  it('フロアの中心が図の真ん中に、窓ぎわまでが図の中に入る', () => {
    expect(toFloorShade({ x: 0, z: 0 })).toEqual([0.5, 0.5])
    for (const side of [-1, 1]) {
      const [u, v] = toFloorShade({ x: side * TOWER.glazing, z: side * TOWER.glazing })
      expect(Math.min(u, v)).toBeGreaterThanOrEqual(0)
      expect(Math.max(u, v)).toBeLessThanOrEqual(1)
    }
  })
})

describe('getTopLight', () => {
  it('天井でいちばん明るく、下へ行くほど暗くなる', () => {
    expect(getTopLight(TOWER.height)).toBeCloseTo(1)
    expect(getTopLight(2)).toBeLessThan(getTopLight(3))
    expect(getTopLight(0)).toBeGreaterThan(0.6)
  })
})

describe('createLightPool', () => {
  it('渡した高さに、水平に置く', () => {
    const pool = createLightPool([4, 1.6], 0.75)
    for (const y of getHeights(pool)) expect(y).toBeCloseTo(0.75)
    expect(pool.getAttribute('uv1').count).toBe(4)
  })
})

describe('createContacts', () => {
  const contacts = createContacts([{ center: [1, 2], size: [0.4, 0.2] }], 0.75, {
    reach: 0.05,
    darkest: 0.4,
  })
  const position = contacts.getAttribute('position')
  const color = contacts.getAttribute('color')

  it('物のふちがいちばん濃く、陰の端では消える', () => {
    for (let i = 0; i < position.count; i++) {
      const isOutside =
        Math.abs(position.getX(i) - 1) > 0.201 || Math.abs(position.getZ(i) - 2) > 0.101
      expect(color.getW(i)).toBeCloseTo(isOutside ? 0 : 0.4, 2)
      expect(position.getY(i)).toBeCloseTo(0.75)
    }
  })

  it('面は全部、上を向く', () => {
    const indices = Array.from(contacts.index?.array ?? [])
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices
        .slice(i, i + 3)
        .map((index) => new Vector3().fromBufferAttribute(position, index))
      // 角では同じ点が 3 つ重なるので、つぶれた面は 0 になる
      expect(b.sub(a).cross(c.sub(a)).y).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('椅子の殻', () => {
  it('形が壊れず、左右が対称で、角が丸い', () => {
    const position = createShell().getAttribute('position')
    const xs = Array.from({ length: position.count }, (_, i) => position.getX(i))
    expect(Array.from(position.array).every(Number.isFinite)).toBe(true)
    expect(Math.max(...xs)).toBeCloseTo(-Math.min(...xs), 3)
    // 背もたれの上の端は、角を丸めた分だけ真ん中より狭い
    const [topLeft, topRight] = [
      position.getX(position.count / 2 - 9),
      position.getX(position.count / 2 - 1),
    ]
    expect(topRight - topLeft).toBeLessThan(Math.max(...xs) * 1.5)
  })
})
