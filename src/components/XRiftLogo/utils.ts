import { Path, Shape } from 'three'

const NUMBER = /-?\d*\.?\d+(?:e-?\d+)?/g

/** M・C・Z だけでできた SVG のパスを、立体にできる形にする。SVG は y が下向きなので上下を返す */
export const parsePath = (d: string): Shape => {
  const outlines = d
    .split('M')
    .slice(1)
    .map((outline, index) => {
      const path = index === 0 ? new Shape() : new Path()
      const [start, ...curves] = outline.replace(/Z\s*$/, '').split('C')
      const [startX, startY] = (start.match(NUMBER) ?? []).map(Number)
      path.moveTo(startX, -startY)
      for (const curve of curves) {
        const points = (curve.match(NUMBER) ?? []).map(Number)
        for (let i = 0; i + 5 < points.length; i += 6) {
          const [x1, y1, x2, y2, x, y] = points.slice(i, i + 6)
          path.bezierCurveTo(x1, -y1, x2, -y2, x, -y)
        }
      }
      return path
    })
  // 2 つ目からの輪郭は、文字の中の抜き
  const [shape, ...holes] = outlines
  if (!(shape instanceof Shape)) throw new Error('ロゴのパスを読めませんでした')
  shape.holes = holes
  return shape
}
