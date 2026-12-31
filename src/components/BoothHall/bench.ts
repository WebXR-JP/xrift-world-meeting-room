import { ExtrudeGeometry, Shape } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { BOOTH, type Booth } from '../../booths'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { at } from '../../polar'
import { SURFACES } from '../../surfaces'
import { BENCH, SCREEN } from './constants'
import { createBoard, DIVIDERS, LENGTH, placeAt } from './dividers'
import { SCREEN_WOOD } from './screens'

const PAD_THICKNESS = 0.15
const BASE_TOP = BENCH.seatHeight - PAD_THICKNESS
const COLOR = { back: '#75897d', pad: '#6d8377' } as const
const WEAVE = [1 / SURFACES.fabric.tileSize, 1 / SURFACES.fabric.tileSize] as const

/** 縦に何本も溝を入れた背もたれ。原点は芯の板の表面の下の端で、+x を向く */
const createChanneledBack = (length: number) => {
  const channels = Math.round(length / 0.17)
  const pitch = length / channels
  const thickness = BENCH.back - BENCH.core
  const shape = new Shape().moveTo(-length / 2, 0).lineTo(-length / 2, thickness * 0.3)
  for (let index = 0; index < channels; index++) {
    const start = -length / 2 + index * pitch
    shape.bezierCurveTo(
      start + pitch * 0.12,
      thickness * 1.18,
      start + pitch * 0.88,
      thickness * 1.18,
      start + pitch,
      thickness * 0.3,
    )
  }
  shape.lineTo(length / 2, 0)
  const height = BENCH.backHeight - BASE_TOP
  const geometry = new ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 6,
  })
    .rotateX(-Math.PI / 2)
    .rotateY(-Math.PI / 2)
    .translate(BENCH.core, BASE_TOP, 0)
  // 溝の底だけを折り目に残し、ふくらみは滑らかに見せる
  return toCreasedNormals(geometry, 0.9)
}

export const BENCH_BACKS = mergeParts(
  DIVIDERS.flatMap(({ angle, side }) =>
    placeAt(
      [
        {
          geometry: createChanneledBack(LENGTH - 0.02),
          color: COLOR.back,
          rotation: [0, side > 0 ? 0 : Math.PI, 0],
          uvScale: WEAVE,
        },
      ],
      angle,
    ),
  ),
  { floorY: 0 },
)

const CAP = 0.03
/** 床から浮いて見せる台の高さ */
const KICK = 0.06
const FRAMES = DIVIDERS.flatMap(({ angle, side }, index) => {
  /** 背もたれの木の部分。背中の側は、板の厚みだけ */
  const width = BENCH.core + BENCH.back + 0.02
  const middle = (side * (BENCH.back - BENCH.core)) / 2
  return placeAt(
    [
      {
        geometry: createBoard(BENCH.core * 2, BENCH.backHeight - KICK, LENGTH),
        color: COLORS.walnut,
        position: [0, (BENCH.backHeight + KICK) / 2, 0],
        uvShift: [index * 0.29, index * 0.41],
      },
      // 背もたれの上の笠木
      {
        geometry: createBoard(width, CAP, LENGTH + 0.02),
        color: COLORS.walnut,
        position: [middle, BENCH.backHeight + CAP / 2, 0],
        uvShift: [index * 0.37, index * 0.13],
      },
      // 両端の側板。クッションの切り口を隠し、目隠しの柱になる。窓の側だけは景色のために低くする
      ...[-1, 1].map((end): Part => {
        const top = end < 0 ? BENCH.backHeight : SCREEN.top
        return {
          geometry: createBoard(width, top - SCREEN.gap, 0.025),
          color: COLORS.walnut,
          position: [middle, (top + SCREEN.gap) / 2, end * (LENGTH / 2 + 0.002)],
          uvShift: [index * 0.53, 0.2],
        }
      }),
      {
        geometry: createBoard(BENCH.front - 0.05, BASE_TOP - KICK, LENGTH),
        color: COLORS.walnut,
        position: [(side * (BENCH.front - 0.05)) / 2, (BASE_TOP + KICK) / 2, 0],
        uvShift: [index * 0.19, index * 0.31],
      },
      // 床から浮いて見せる、引っ込めた台
      {
        geometry: createBoard(BENCH.front - 0.12, KICK, LENGTH - 0.08),
        color: '#1d1a18',
        position: [(side * (BENCH.front - 0.12)) / 2, KICK / 2, 0],
      },
    ],
    angle,
  )
})
export const BENCH_WOOD = mergeParts([...FRAMES, ...SCREEN_WOOD], { floorY: 0 })

const SEATS_PER_BENCH = 2
const SEAT_WIDTH = LENGTH / SEATS_PER_BENCH
const SEAT_DEPTH = BENCH.front - BENCH.back + 0.02

/** 1 人分の座面。原点は座る所で、-z が前 */
export const SEAT_PAD = mergeParts([
  {
    geometry: new RoundedBoxGeometry(SEAT_WIDTH - 0.008, PAD_THICKNESS, SEAT_DEPTH, 3, 0.04),
    color: COLOR.pad,
    position: [0, -PAD_THICKNESS / 2, 0],
    uvScale: WEAVE,
  },
])

/** 席から立ったときに出る、通路の側の距離 */
const EXIT = 0.55

interface BoothSeat {
  id: string
  position: [number, number, number]
  yaw: number
  /** 右へどれだけ動いて降りるか */
  exitRight: number
}

/** その席の、左右のベンチの座る所。番号は、ベンチごとに通路の側から数える */
export const getSeats = (booth: Booth) =>
  DIVIDERS.filter((divider) => divider.booth === booth).flatMap(({ angle, side }) =>
    Array.from({ length: SEATS_PER_BENCH }, (_, seat): BoothSeat => {
      const distance = BOOTH.inner + (seat + 0.5) * SEAT_WIDTH
      // 仕切りから離れる向きに座る
      const facing = angle + (side * Math.PI) / 2
      const [x, , z] = at(distance, angle)
      const [offsetX, , offsetZ] = at((BENCH.back + BENCH.front) / 2, facing)
      return {
        id: `${booth.id}-${side > 0 ? 'left' : 'right'}-${seat}`,
        position: [x + offsetX, BENCH.seatHeight, z + offsetZ],
        yaw: -facing,
        // 時計回りを向いて座ると、右が建物の中心の側になる
        exitRight: (distance - BOOTH.inner + EXIT) * side,
      }
    }),
  )
