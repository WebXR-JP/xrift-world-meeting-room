import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BoxGeometry } from 'three'
import { COLORS, STAGE, STAGE_FLOOR_Y, TOWER } from '../../../../constants'
import { mergeParts, type Part } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { STAGE_ROOM } from '../../../../rooms'
import { SURFACES } from '../../../../surfaces'
import { TIERS } from '../../constants'
import { createPlatformSides, createPlatformTop, getSpan } from '../../outline'

const PLANK = '#b49774'

/** 奥の壁の裏まで床を延ばして、すき間を見せない */
const DECKS = [
  { from: -0.04, to: STAGE.depth, bottom: 0, top: STAGE_FLOOR_Y },
  { from: STAGE.depth, to: STAGE.depth + STAGE.stepDepth, bottom: 0, top: STAGE.stepHeight },
].map((deck) => ({ ...deck, tileSize: SURFACES.wood.tileSize }))

const WOOD = mergeParts(
  [
    ...DECKS.flatMap((deck) => [createPlatformTop(deck), createPlatformSides(deck)]),
    ...TIERS.map((tier) => createPlatformSides({ ...tier, tileSize: SURFACES.wood.tileSize })),
  ].map((geometry) => ({ geometry, color: PLANK })),
  { shade: 'own' },
)

/** 客席の段の上は、部屋の床と同じじゅうたん */
const CARPET = mergeParts(
  TIERS.map((tier) => ({
    geometry: createPlatformTop({ ...tier, tileSize: SURFACES.carpet.tileSize }),
    color: STAGE_ROOM.color,
  })),
  { shade: 'own' },
)

/** 段のふちの光。上り下りする所と、壇の端の目印になる */
const createEdgeLight = (z: number, y: number, side: 1 | -1): Part => {
  const { left, right } = getSpan(z)
  return {
    geometry: new BoxGeometry(right - left - 0.05, 0.014, 0.012),
    color: COLORS.warmLight,
    position: [(left + right) / 2, y - 0.035, z + side * 0.004],
  }
}
const EDGE_LIGHTS = mergeParts(
  [
    ...DECKS.map(({ to, top }) => createEdgeLight(to, top, 1)),
    ...TIERS.flatMap(({ from, to, top }) => [
      createEdgeLight(from, top, -1),
      createEdgeLight(to, top, 1),
    ]),
  ],
  { isPlain: true },
)

/** 壇の後ろの壁。部屋を分ける壁と窓の間に、客席と向かい合わせに立てる */
const WALL = { thickness: 0.05, ...getSpan(0, TOWER.glazing - 0.04) } as const
const WALL_WIDTH = WALL.right - WALL.left
const WALL_X = (WALL.left + WALL.right) / 2

const SLAT = { pitch: 0.11, width: 0.055, depth: 0.045 } as const
const SLAT_AREA = { left: getSpan(0).left + 0.05, right: WALL.right - 0.27 } as const
const SLAT_COUNT = Math.floor((SLAT_AREA.right - SLAT_AREA.left) / SLAT.pitch) + 1
/** 黒い縦格子。手前の人や画面を引き立てる */
const BACKDROP = mergeParts(
  [
    {
      geometry: new BoxGeometry(WALL_WIDTH, TOWER.height, WALL.thickness),
      color: '#232528',
      position: [WALL_X, TOWER.height / 2, -WALL.thickness / 2],
    },
    ...Array.from(
      { length: SLAT_COUNT },
      (_, index): Part => ({
        geometry: new BoxGeometry(SLAT.width, TOWER.height - STAGE_FLOOR_Y, SLAT.depth),
        color: index % 5 ? '#2e3034' : '#383b3f',
        position: [
          SLAT_AREA.right - index * SLAT.pitch,
          (TOWER.height + STAGE_FLOOR_Y) / 2,
          SLAT.depth / 2,
        ],
      }),
    ),
  ],
  { isPlain: true },
)

const SMOOTH = { friction: 0, restitution: 0 } as const

/** 木の壇と後ろの壁、後ろの列ほど高くなる客席の床 */
export const StageDeck = () => (
  <>
    <RigidBody type="fixed" colliders="trimesh" includeInvisible {...SMOOTH}>
      <mesh geometry={WOOD} material={MATERIALS.planks} castShadow />
      <mesh geometry={CARPET} material={MATERIALS.carpet} castShadow />
    </RigidBody>
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider
        position={[WALL_X, TOWER.height / 2, -WALL.thickness / 2]}
        args={[WALL_WIDTH / 2, TOWER.height / 2, WALL.thickness / 2]}
        {...SMOOTH}
      />
    </RigidBody>
    <mesh geometry={EDGE_LIGHTS} material={MATERIALS.light} />
    <mesh geometry={BACKDROP} material={MATERIALS.painted} />
  </>
)
