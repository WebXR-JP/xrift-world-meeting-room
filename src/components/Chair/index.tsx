import { Seat } from '@xrift/world-components'
import { CylinderGeometry } from 'three'
import { COLORS } from '../../constants'
import { createRod, mergeParts, type Part } from '../../geometry'
import { MATERIALS } from '../../materials'
import { createShell } from './shell'

const SEAT_HEIGHT = 0.45

/** 会議室では前が机でふさがっているので、椅子の後ろへ降ろす */
const EXIT_OFFSET = { forward: -0.75 }

const SHELL = createShell()
const LEG_COLOR = '#1b1d1f'

const FOUR_LEGS: Part[] = [-1, 1].flatMap((side): Part[] => [
  ...[-1, 1].map((end) => ({
    geometry: createRod(
      [side * 0.13, -0.045, end * 0.12],
      [side * 0.225, -SEAT_HEIGHT, end * 0.215],
      0.0095,
    ),
    color: LEG_COLOR,
  })),
  {
    geometry: createRod([side * 0.13, -0.045, -0.12], [side * 0.13, -0.045, 0.12], 0.0095),
    color: LEG_COLOR,
  },
])

/** 支柱 1 本と、床に広がる 5 本の足 */
const SWIVEL_LEGS: Part[] = [
  {
    geometry: new CylinderGeometry(0.022, 0.026, 0.34, 12),
    color: COLORS.aluminium,
    position: [0, -0.2, 0],
  },
  ...Array.from({ length: 5 }, (_, index): Part[] => {
    const angle = (index / 5) * Math.PI * 2
    const [x, z] = [Math.sin(angle) * 0.27, Math.cos(angle) * 0.27]
    return [
      {
        geometry: createRod([0, -0.345, 0], [x, -SEAT_HEIGHT + 0.06, z], 0.014),
        color: COLORS.aluminium,
      },
      {
        geometry: new CylinderGeometry(0.027, 0.027, 0.03, 10).rotateZ(Math.PI / 2),
        color: LEG_COLOR,
        position: [x, -SEAT_HEIGHT + 0.027, z],
        rotation: [0, angle, 0],
      },
    ]
  }).flat(),
]

const LEGS = { fixed: FOUR_LEGS, swivel: SWIVEL_LEGS } as const
type Base = keyof typeof LEGS

const createChair = (color: string, base: Base) =>
  mergeParts([{ geometry: SHELL, color }, ...LEGS[base]], { floorY: -SEAT_HEIGHT })

const geometries = new Map<string, ReturnType<typeof createChair>>()
const getGeometry = (color: string, base: Base) => {
  const key = `${color}-${base}`
  const geometry = geometries.get(key) ?? createChair(color, base)
  geometries.set(key, geometry)
  return geometry
}

interface Props {
  id: string
  position: readonly [number, number, number]
  /** 座ったときの向き（ラジアン）。0 で奥（-z）を向く */
  yaw: number
  /** 布の色 */
  color?: string
  /** 足の形。swivel は事務用の回転椅子 */
  base?: Base
}

/** 座面と背もたれがつながった、布張りの椅子。position は置く床の位置 */
export const Chair = ({
  id,
  position: [x, y, z],
  yaw,
  color = COLORS.chair,
  base = 'fixed',
}: Props) => (
  <Seat id={id} position={[x, y + SEAT_HEIGHT, z]} rotation={[0, yaw, 0]} exitOffset={EXIT_OFFSET}>
    <mesh geometry={getGeometry(color, base)} material={MATERIALS.fabric} castShadow />
  </Seat>
)
