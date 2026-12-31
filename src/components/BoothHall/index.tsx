import { RigidBody } from '@react-three/rapier'
import { Seat } from '@xrift/world-components'
import { BOOTH, BOOTH_HALL, BOOTH_HALL_MIDDLE, BOOTHS } from '../../booths'
import { COLORS, TOWER, WALLS, WINDOW_SIDE } from '../../constants'
import { mergeParts } from '../../geometry'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import { MATERIALS } from '../../materials'
import { at, degrees } from '../../polar'
import { createRandom } from '../../random'
import { ArcColliders } from '../ArcColliders'
import { HearingBoard } from '../HearingBoard'
import { Plant } from '../Plant'
import { createPlanterBox, createPlanterGreens, type Planter } from '../Planters/planter'
import { SofaSet } from '../SofaSet'
import { WallMount } from '../WallMount'
import { BENCH_BACKS, BENCH_WOOD, getSeats, SEAT_PAD } from './bench'
import { SCREEN_GLASS } from './screens'
import { SOFAS } from './sofas'
import {
  BOOTH_CONTACTS,
  BOOTH_ITEMS,
  getCollider,
  LAMP_GLOWS,
  LAMP_POOLS,
  TABLE_TOPS,
} from './table'

/** 廊下との境目の、腰の高さの植え込み。真ん中を入り口に空ける */
const ENTRY = degrees(15)
const PLANTERS = [
  { from: BOOTH_HALL.from + degrees(0.4), to: BOOTH_HALL_MIDDLE - ENTRY / 2 },
  { from: BOOTH_HALL_MIDDLE + ENTRY / 2, to: BOOTH_HALL.to - degrees(0.4) },
].map(
  (sector): Planter => ({
    ...sector,
    inner: TOWER.front - 0.05,
    outer: TOWER.front + 0.33,
    height: 0.78,
  }),
)
const PLANTER_BOXES = mergeParts(
  PLANTERS.flatMap((planter) => createPlanterBox(planter, COLORS.walnut)),
  { floorY: 0 },
)
const random = createRandom(27)
const PLANTER_GREENS = mergeParts(
  PLANTERS.flatMap((planter) => createPlanterGreens(planter, 90, random)),
  { isPlain: true },
)

/** ボックス席の間と、両端の窓ぎわ */
const PLANTS = [-1.5, -0.5, 0.5, 1.5].map((place, index) => ({
  position: at(WINDOW_SIDE, BOOTH_HALL_MIDDLE + place * BOOTH.step),
  yaw: index * 2.2 + 1.2,
  scale: index % 2 ? 1.1 : 1,
}))

const BOOTH_GROUPS = BOOTHS.map((booth) => ({
  id: booth.id,
  colliders: [getCollider(booth)],
  seats: getSeats(booth),
}))

interface Props {
  roomVoice: RoomVoice
}

/** 部屋に区切らない場所。手前はソファ、窓ぎわは目隠しで囲ったボックス席で、声は同じ席の人どうしだけに聞こえる */
export const BoothHall = ({ roomVoice }: Props) => (
  <>
    <mesh geometry={PLANTER_BOXES} material={MATERIALS.wood} castShadow />
    <mesh geometry={PLANTER_GREENS} material={MATERIALS.leaf} castShadow />
    <mesh geometry={BENCH_BACKS} material={MATERIALS.fabric} castShadow />
    <mesh geometry={BENCH_WOOD} material={MATERIALS.wood} castShadow />
    <mesh geometry={SCREEN_GLASS} material={MATERIALS.reededGlass} />
    <mesh geometry={TABLE_TOPS} material={MATERIALS.wood} castShadow />
    <mesh geometry={BOOTH_ITEMS} material={MATERIALS.painted} />
    <mesh geometry={BOOTH_CONTACTS} material={MATERIALS.contact} />
    <mesh geometry={LAMP_GLOWS} material={MATERIALS.light} />
    <mesh geometry={LAMP_POOLS} material={MATERIALS.lampPool} />

    <SofaSet set={SOFAS} />

    <RigidBody type="fixed" colliders={false}>
      <ArcColliders arcs={PLANTERS.map((planter) => ({ ...planter, bottom: 0, top: 1.1 }))} />
    </RigidBody>
    {BOOTH_GROUPS.map(({ id, colliders, seats }) => (
      // 席を同じ RigidBody に入れないと、箱にさえぎられて、席を狙っても選べない
      <RigidBody key={id} type="fixed" colliders={false}>
        <ArcColliders arcs={colliders} />
        {seats.map((seat) => (
          <Seat
            key={seat.id}
            id={seat.id}
            position={seat.position}
            rotation={[0, seat.yaw, 0]}
            exitOffset={{ forward: 0.15, right: seat.exitRight }}
          >
            <mesh geometry={SEAT_PAD} material={MATERIALS.fabric} />
          </Seat>
        ))}
      </RigidBody>
    ))}
    {PLANTS.map((plant) => (
      <Plant key={plant.yaw} {...plant} />
    ))}
    <WallMount angle={WALLS.officeStart} side={1} distance={18.45}>
      <HearingBoard position={[0, 1.62, 0]} roomVoice={roomVoice} />
    </WallMount>
  </>
)
