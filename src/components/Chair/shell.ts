import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'

/** 横から見た、座面から背もたれまでの線。y が高さ、z が後ろ。x には半分の幅を入れておく */
const PROFILE = new CatmullRomCurve3(
  [
    [0.232, -0.055, -0.245],
    [0.236, -0.014, -0.215],
    [0.24, 0, -0.1],
    [0.242, -0.006, 0.05],
    [0.24, 0.03, 0.165],
    [0.235, 0.13, 0.222],
    [0.226, 0.27, 0.252],
    [0.219, 0.37, 0.272],
    [0.216, 0.405, 0.281],
  ].map(([x, y, z]) => new Vector3(x, y, z)),
)
const ROWS = 16
const LENGTH = PROFILE.getLength()
/** 四隅の丸み */
const CORNER = 0.085

/** 端から away だけ入った所の、丸みで削れる幅 */
const getCornerCut = (away: number) => {
  const rest = Math.max(0, CORNER - away)
  return CORNER - Math.sqrt(CORNER ** 2 - rest ** 2)
}

const COLUMNS = 8
const THICKNESS = 0.018

/** 座面と背もたれがつながった、1 枚の殻。左右のふちを体の方へ起こす */
export const createShell = () => {
  const width = COLUMNS + 1
  const surface = Array.from({ length: ROWS + 1 }, (_, row) => {
    // 丸みがなめらかに出るよう、両端ほど細かく刻む
    const along = (1 - Math.cos((row / ROWS) * Math.PI)) / 2
    const { x, y, z } = PROFILE.getPointAt(along)
    const half = x - getCornerCut(Math.min(along, 1 - along) * LENGTH)
    // 座面では上へ、背もたれでは前へ、ふちを起こす
    const backness = Math.min(1, Math.max(0, (y - 0.01) / 0.12))
    return Array.from({ length: width }, (_, column) => {
      const u = (column / COLUMNS) * 2 - 1
      // 丸めた角の所は幅が狭いので、その分だけ起こし方も弱くする
      const curl = ((u * half) / x) ** 2 * 0.045
      return [u * half, y + curl * (1 - backness), z - curl * 1.3 * backness]
    }).flat()
  }).flat()

  const count = surface.length / 3
  const indices: number[] = []
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const a = row * width + column
      indices.push(a, a + width, a + 1, a + 1, a + width, a + width + 1)
    }
  }
  const top = new BufferGeometry()
  top.setAttribute('position', new Float32BufferAttribute(surface, 3))
  top.setIndex(indices)
  top.computeVertexNormals()
  const normal = top.getAttribute('normal')

  const positions = [...surface]
  const normals = Array.from(normal.array)
  for (let i = 0; i < count; i++) {
    positions.push(
      surface[i * 3] - normal.getX(i) * THICKNESS,
      surface[i * 3 + 1] - normal.getY(i) * THICKNESS,
      surface[i * 3 + 2] - normal.getZ(i) * THICKNESS,
    )
    normals.push(-normal.getX(i), -normal.getY(i), -normal.getZ(i))
  }
  const all = [...indices]
  for (let i = 0; i < indices.length; i += 3) {
    all.push(indices[i] + count, indices[i + 2] + count, indices[i + 1] + count)
  }
  // 表と裏のふちをつなぐ
  const rim = [
    ...Array.from({ length: COLUMNS }, (_, i) => i),
    ...Array.from({ length: ROWS }, (_, i) => i * width + COLUMNS),
    ...Array.from({ length: COLUMNS }, (_, i) => ROWS * width + COLUMNS - i),
    ...Array.from({ length: ROWS }, (_, i) => (ROWS - i) * width),
  ]
  rim.forEach((a, index) => {
    const b = rim[(index + 1) % rim.length]
    all.push(a, b, a + count, b, b + count, a + count)
  })

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute(
    'uv',
    new Float32BufferAttribute(
      Array.from({ length: count * 2 }, (_, i) => [
        positions[i * 3] * 3,
        (positions[i * 3 + 1] + positions[i * 3 + 2]) * 3,
      ]).flat(),
      2,
    ),
  )
  geometry.setIndex(all)
  return geometry
}
