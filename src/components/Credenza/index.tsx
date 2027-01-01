import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BoxGeometry } from 'three'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { MATERIALS } from '../../materials'

const SIZE = { height: 0.66, depth: 0.4 } as const
const DOOR_WIDTH = 0.675
const LEG = 0.1

/** 低い収納。原点は、壁に付く面の床の真ん中 */
const createCredenza = (doors: number) => {
  const width = doors * DOOR_WIDTH
  return mergeParts(
    [
      {
        geometry: new BoxGeometry(width, SIZE.height - LEG, SIZE.depth - 0.02),
        color: COLORS.walnut,
        position: [0, LEG + (SIZE.height - LEG) / 2, (SIZE.depth - 0.02) / 2],
      },
      ...Array.from(
        { length: doors },
        (_, index): Part => ({
          geometry: new BoxGeometry(DOOR_WIDTH - 0.012, SIZE.height - LEG - 0.05, 0.02),
          color: '#776050',
          position: [
            (index - (doors - 1) / 2) * DOOR_WIDTH,
            LEG + (SIZE.height - LEG - 0.03) / 2,
            SIZE.depth - 0.01,
          ],
        }),
      ),
      ...[-1, 1].map(
        (side): Part => ({
          geometry: new BoxGeometry(0.03, LEG, SIZE.depth - 0.08),
          color: COLORS.frame,
          position: [side * (width / 2 - 0.2), LEG / 2, SIZE.depth / 2],
        }),
      ),
    ],
    { floorY: 0 },
  )
}

/** 扉の枚数ごとの形 */
const CREDENZAS = { 4: createCredenza(4), 5: createCredenza(5) } as const

interface Props {
  /** 扉の枚数。増やすと、その分だけ長くなる */
  doors?: keyof typeof CREDENZAS
}

/** 壁に沿って置く、低い収納 */
export const Credenza = ({ doors = 4 }: Props) => (
  <>
    <mesh geometry={CREDENZAS[doors]} material={MATERIALS.wood} castShadow />
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider
        position={[0, SIZE.height / 2, SIZE.depth / 2]}
        args={[(doors * DOOR_WIDTH) / 2, SIZE.height / 2, SIZE.depth / 2]}
        friction={0}
        restitution={0}
      />
    </RigidBody>
  </>
)
