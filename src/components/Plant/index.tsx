import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { CylinderGeometry, LatheGeometry, Vector2 } from 'three'
import { createRod, mergeParts, type Part } from '../../geometry'
import { MATERIALS } from '../../materials'
import { createRandom } from '../../random'
import { createBroadLeaf } from './foliage'

const POT = { radius: 0.24, height: 0.46 } as const
const GOLDEN_ANGLE = 2.4

const POT_PARTS: Part[] = [
  {
    geometry: new LatheGeometry(
      [
        new Vector2(0, 0),
        new Vector2(POT.radius * 0.72, 0),
        new Vector2(POT.radius * 0.86, 0.06),
        new Vector2(POT.radius, POT.height),
        new Vector2(POT.radius - 0.025, POT.height),
        new Vector2(POT.radius - 0.03, POT.height - 0.05),
      ],
      28,
    ),
    color: '#2b2d30',
  },
  {
    geometry: new CylinderGeometry(POT.radius - 0.03, POT.radius - 0.03, 0.01, 20),
    color: '#3b2d22',
    position: [0, POT.height - 0.05, 0],
  },
]

interface Branch {
  angle: number
  lean: number
  height: number
  leaves: number
}

/** 根元から分かれた幹。先の方ほど葉を茂らせる */
const createBranch = ({ angle, lean, height, leaves }: Branch, seed: number): Part[] => {
  const random = createRandom(seed)
  const pointAt = (ratio: number): [number, number, number] => {
    // 上へ行くほど、外へゆるく反らせる
    const reach = lean * ratio ** 1.6
    return [Math.sin(angle) * reach, POT.height - 0.05 + height * ratio, Math.cos(angle) * reach]
  }
  const stems = [0, 1, 2].map(
    (index): Part => ({
      geometry: createRod(pointAt(index / 3), pointAt((index + 1) / 3), 0.013 - index * 0.003, 5),
      color: '#5d4a38',
    }),
  )
  return [
    ...stems,
    ...Array.from({ length: leaves }, (_, index): Part => {
      const ratio = 0.38 + (index / leaves) * 0.64
      const [x, y, z] = pointAt(ratio)
      return createBroadLeaf(
        {
          position: [x, y, z],
          angle: angle + index * GOLDEN_ANGLE + random() * 0.5,
          tilt: 1.25 - (index / leaves) * 0.85 + (random() - 0.5) * 0.3,
          size: 0.24 + random() * 0.08 - Math.abs(ratio - 0.65) * 0.14,
        },
        random,
      )
    }),
  ]
}

const PLANT = mergeParts(
  [
    ...POT_PARTS,
    ...createBranch({ angle: 0.4, lean: 0.12, height: 1.55, leaves: 30 }, 1),
    ...createBranch({ angle: 2.6, lean: 0.34, height: 1.2, leaves: 24 }, 2),
    ...createBranch({ angle: 4.7, lean: 0.3, height: 0.85, leaves: 18 }, 3),
  ],
  { isPlain: true, floorY: 0 },
)

interface Props {
  position: [number, number, number]
  /** 同じ形が並んで見えないように回す（ラジアン） */
  yaw?: number
  scale?: number
}

/** 黒い鉢の、背の高い植物 */
export const Plant = ({ position, yaw = 0, scale = 1 }: Props) => (
  <RigidBody type="fixed" colliders={false} position={position}>
    <CylinderCollider
      position={[0, 0.6, 0]}
      args={[0.6, POT.radius]}
      friction={0}
      restitution={0}
    />
    <mesh
      geometry={PLANT}
      material={MATERIALS.leaf}
      rotation={[0, yaw, 0]}
      scale={scale}
      castShadow
    />
  </RigidBody>
)
