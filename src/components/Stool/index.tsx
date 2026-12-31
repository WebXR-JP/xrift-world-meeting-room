import { Seat } from '@xrift/world-components'
import { CylinderGeometry, LatheGeometry, Vector2 } from 'three'
import { mergeParts } from '../../geometry'
import { MATERIALS } from '../../materials'

const HEIGHT = 0.42
const RADIUS = 0.24
/** 机の方を向いて座るので、降りるときは後ろへ */
const EXIT_OFFSET = { forward: -0.7 }

const PROFILE = [
  [RADIUS - 0.035, 0.03],
  [RADIUS - 0.008, 0.045],
  [RADIUS, 0.08],
  [RADIUS, HEIGHT - 0.07],
  [RADIUS - 0.012, HEIGHT - 0.028],
  [RADIUS - 0.05, HEIGHT - 0.004],
  [0, HEIGHT],
].map(([radius, y]) => new Vector2(radius, y - HEIGHT))

const createStool = (color: string) =>
  mergeParts(
    [
      // 側面の模様は、まわり 1.5m・高さ 60cm ほどを 1 周とする
      { geometry: new LatheGeometry(PROFILE, 32), color, uvScale: [5, 2] },
      {
        geometry: new CylinderGeometry(RADIUS - 0.045, RADIUS - 0.045, 0.03, 24),
        color: '#1b1d1f',
        position: [0, 0.015 - HEIGHT, 0],
      },
    ],
    { floorY: -HEIGHT },
  )

const geometries = new Map<string, ReturnType<typeof createStool>>()
const getGeometry = (color: string) => {
  const geometry = geometries.get(color) ?? createStool(color)
  geometries.set(color, geometry)
  return geometry
}

interface Props {
  id: string
  position: readonly [number, number, number]
  /** 座ったときの向き（ラジアン）。0 で奥（-z）を向く */
  yaw: number
  color: string
}

/** 円柱の形の、布張りの丸椅子 */
export const Stool = ({ id, position: [x, y, z], yaw, color }: Props) => (
  <Seat id={id} position={[x, y + HEIGHT, z]} rotation={[0, yaw, 0]} exitOffset={EXIT_OFFSET}>
    <mesh geometry={getGeometry(color)} material={MATERIALS.fabric} castShadow />
  </Seat>
)
