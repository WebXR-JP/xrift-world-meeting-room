import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BoxGeometry } from 'three'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { MATERIALS } from '../../materials'

const SIZE = { width: 2.7, height: 0.66, depth: 0.4 } as const
const DOORS = 4
const DOOR_WIDTH = SIZE.width / DOORS
const LEG = 0.1

/** 低い収納。原点は、壁に付く面の床の真ん中 */
const CREDENZA = mergeParts(
  [
    {
      geometry: new BoxGeometry(SIZE.width, SIZE.height - LEG, SIZE.depth - 0.02),
      color: COLORS.walnut,
      position: [0, LEG + (SIZE.height - LEG) / 2, (SIZE.depth - 0.02) / 2],
    },
    ...Array.from(
      { length: DOORS },
      (_, index): Part => ({
        geometry: new BoxGeometry(DOOR_WIDTH - 0.012, SIZE.height - LEG - 0.05, 0.02),
        color: '#776050',
        position: [
          (index - (DOORS - 1) / 2) * DOOR_WIDTH,
          LEG + (SIZE.height - LEG - 0.03) / 2,
          SIZE.depth - 0.01,
        ],
      }),
    ),
    ...[-1, 1].map(
      (side): Part => ({
        geometry: new BoxGeometry(0.03, LEG, SIZE.depth - 0.08),
        color: COLORS.frame,
        position: [side * (SIZE.width / 2 - 0.2), LEG / 2, SIZE.depth / 2],
      }),
    ),
  ],
  { floorY: 0 },
)

/** 壁に沿って置く、低い収納 */
export const Credenza = () => (
  <>
    <mesh geometry={CREDENZA} material={MATERIALS.wood} castShadow />
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider
        position={[0, SIZE.height / 2, SIZE.depth / 2]}
        args={[SIZE.width / 2, SIZE.height / 2, SIZE.depth / 2]}
        friction={0}
        restitution={0}
      />
    </RigidBody>
  </>
)
