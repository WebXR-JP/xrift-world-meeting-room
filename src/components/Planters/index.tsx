import { RigidBody } from '@react-three/rapier'
import { TOWER } from '../../constants'
import { mergeParts } from '../../geometry'
import { MATERIALS } from '../../materials'
import { degrees } from '../../polar'
import { createRandom } from '../../random'
import { ArcColliders } from '../ArcColliders'
import { createPlanterBox, createPlanterGreens, type Planter } from './planter'

/** 廊下の、柱と柱の間 */
const PLANTERS = [
  [66, 92],
  [104, 130],
  [-92, -66],
  [-130, -104],
].map(
  ([from, to]): Planter => ({
    from: degrees(from),
    to: degrees(to),
    inner: TOWER.core + 0.05,
    outer: TOWER.core + 0.42,
    height: 0.42,
  }),
)

const BOXES = mergeParts(
  PLANTERS.flatMap((planter) => createPlanterBox(planter)),
  { isPlain: true, floorY: 0 },
)

const LEAVES_PER_PLANTER = 120
const random = createRandom(8)

const GREENS = mergeParts(
  PLANTERS.flatMap((planter) => createPlanterGreens(planter, LEAVES_PER_PLANTER, random)),
  { isPlain: true },
)

/** 廊下の壁に沿った植え込み */
export const Planters = () => (
  <>
    <mesh geometry={BOXES} material={MATERIALS.painted} castShadow />
    <mesh geometry={GREENS} material={MATERIALS.leaf} castShadow />
    <RigidBody type="fixed" colliders={false}>
      <ArcColliders arcs={PLANTERS.map((planter) => ({ ...planter, bottom: 0, top: 1 }))} />
    </RigidBody>
  </>
)
