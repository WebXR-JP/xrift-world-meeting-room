import { QuadraticBezierCurve3, Vector3 } from 'three'
import type { Random } from '../../../random'
import { GROUND_Y } from '../constants'
import type { AvenuePoint } from '../districts'

/** 車が走る道筋。点は等しい間隔に並ぶ */
export interface Route {
  points: Vector3[]
  /** 点と点の間隔（メートル） */
  step: number
  /** 終わりが始まりにつながっている */
  isLoop: boolean
}

/** 道筋の点の、おおよその間隔 */
const SPACING = 7
/** 交差点を曲がり始める、交差点までの距離 */
const CORNER = 19
/** 大通りの端がこれより近ければ、同じ交差点とみなす */
const JUNCTION = 26

/** 折れ線を、等しい間隔の点に取り直す */
export const createRoute = (line: readonly Vector3[], isLoop: boolean): Route => {
  const corners = isLoop ? [...line, line[0]] : line
  const distances = [0]
  for (let i = 1; i < corners.length; i++) {
    distances.push(distances[i - 1] + corners[i].distanceTo(corners[i - 1]))
  }
  const length = distances[distances.length - 1]
  const count = Math.max(4, Math.round(length / SPACING))
  const step = length / count
  let side = 1
  // 輪では、最後の点が最初の点と重なるので置かない
  const points = Array.from({ length: isLoop ? count : count + 1 }, (_, index) => {
    const distance = index * step
    while (side < corners.length - 1 && distances[side] < distance) side++
    const ratio = (distance - distances[side - 1]) / (distances[side] - distances[side - 1])
    return corners[side - 1].clone().lerp(corners[side], ratio)
  })
  return { points, step, isLoop }
}

/** 大通りを、片方へ向かって走る */
interface Way {
  /** 始まりと終わりの交差点の番号 */
  from: number
  to: number
  points: Vector3[]
}

const getHeading = ([first, second]: Vector3[]) =>
  Math.atan2(second.x - first.x, second.z - first.z)

/** 1 本の大通りを、行きと帰りの 2 本にする。端が近いものは、同じ交差点につなぐ */
const createWays = (avenues: readonly (readonly AvenuePoint[])[]) => {
  const junctions: Vector3[] = []
  const findJunction = (end: Vector3) => {
    const known = junctions.findIndex((junction) => junction.distanceTo(end) < JUNCTION)
    if (known >= 0) return known
    junctions.push(end.clone())
    return junctions.length - 1
  }
  return avenues
    .filter((avenue) => avenue.length > 5)
    .flatMap((avenue): Way[] => {
      const points = avenue.map(({ x, z }) => new Vector3(x, GROUND_Y, z))
      const from = findJunction(points[0])
      const to = findJunction(points[points.length - 1])
      return [
        { from, to, points },
        { from: to, to: from, points: [...points].reverse() },
      ]
    })
}

/**
 * 交差点ごとに、入ってくる道から出ていく道を決める。
 * どの道も 1 度ずつ使うので、同じ車線に 2 つの道筋が重ならない。行き止まりには次の道が無い
 */
const connect = (ways: readonly Way[], random: Random) => {
  const next = new Map<Way, Way>()
  for (const junction of new Set(ways.map(({ from }) => from))) {
    const leaving = ways
      .filter(({ from }) => from === junction)
      .sort((a, b) => getHeading(a.points) - getHeading(b.points))
    if (leaving.length < 2) continue
    // 来た道へは戻らない。4 本なら真っすぐ、3 本なら右か左へ曲がる
    const turn =
      leaving.length % 2
        ? Math.floor(leaving.length / 2) + (random() < 0.5 ? 0 : 1)
        : leaving.length / 2
    leaving.forEach((way, index) => {
      // 出ていく道の逆向きが、入ってくる道
      const entering = ways.find(
        ({ to, from, points }) =>
          to === junction && from === way.to && points[points.length - 1].equals(way.points[0]),
      )
      if (entering) next.set(entering, leaving[(index + turn) % leaving.length])
    })
  }
  return next
}

const trim = (points: readonly Vector3[], start: Vector3 | null, end: Vector3 | null) =>
  points.filter(
    (point) =>
      (!start || point.distanceTo(start) > CORNER) && (!end || point.distanceTo(end) > CORNER),
  )

/** つながった道を 1 本の線にする。交差点は、角を丸めて曲がる */
const joinWays = (ways: readonly Way[], isLoop: boolean): Vector3[] => {
  const centers = ways.map(({ points }, index) => {
    const following = ways[index + 1] ?? (isLoop ? ways[0] : null)
    if (!following) return null
    return points[points.length - 1].clone().add(following.points[0]).multiplyScalar(0.5)
  })
  const lines = ways.map(({ points }, index) => {
    const start = index > 0 ? centers[index - 1] : isLoop ? centers[ways.length - 1] : null
    const line = trim(points, start, centers[index])
    return line.length > 1 ? line : [points[Math.floor(points.length / 2)]]
  })
  return lines.flatMap((line, index) => {
    const center = centers[index]
    const following = lines[index + 1] ?? lines[0]
    if (!center) return line
    const corner = new QuadraticBezierCurve3(line[line.length - 1], center, following[0])
    return [...line, ...corner.getPoints(5).slice(1, -1)]
  })
}

/** 大通りの網の目を、車が走り続けられる道筋にまとめる */
export const createAvenueRoutes = (
  avenues: readonly (readonly AvenuePoint[])[],
  random: Random,
): Route[] => {
  const ways = createWays(avenues)
  const next = connect(ways, random)
  const reached = new Set(next.values())
  const used = new Set<Way>()
  const follow = (start: Way): Route => {
    const chain: Way[] = []
    let way: Way | undefined = start
    while (way && !used.has(way)) {
      used.add(way)
      chain.push(way)
      way = next.get(way)
    }
    const isLoop = way === start
    return createRoute(joinWays(chain, isLoop), isLoop)
  }
  // 街の端から入ってくる道筋を先にたどり、残りは街の中を回り続ける
  const starts = ways.filter((way) => !reached.has(way))
  return [...starts, ...ways].flatMap((way) => (used.has(way) ? [] : [follow(way)]))
}
