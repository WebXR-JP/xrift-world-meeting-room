import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { COLORS, ROOM_MIDDLE, TOWER, WALLS } from '../../constants'
import { MATERIALS } from '../../materials'
import { at, turnTo } from '../../polar'
import { ArcColliders } from '../ArcColliders'
import { COLUMNS, WALL_ARCS } from './colliders'
import { CARPET_FLOOR, CEILING, CEILING_LIGHTS, LOUVERS, RUG, TILE_FLOOR, UNDERLAY } from './floors'
import { FILM_BAND, FRONT_FRAMES, FRONT_GLASS, WINDOW_FRAMES, WINDOW_GLASS } from './glass'
import { WALL_WASH } from './wash'
import { COLUMN_PARTS, DARK_TRIM, METAL, PLASTER_WALLS, WOOD_WALLS } from './walls'

const { front, glazing, height, wallThickness } = TOWER
const SLAB: [number, number, number] = [glazing + 1, 0.2, glazing + 1]

/** 体がこすれて止まったり、跳ね返ったりしないようにする */
const SMOOTH = { friction: 0, restitution: 0 } as const

/** 円いフロアの骨組み。床・天井・壁・窓と、部屋の前のガラス */
export const Tower = () => (
  <>
    <mesh geometry={UNDERLAY}>
      <meshBasicMaterial color={COLORS.frame} />
    </mesh>
    <mesh geometry={TILE_FLOOR} material={MATERIALS.tile} />
    <mesh geometry={CARPET_FLOOR} material={MATERIALS.carpet} />
    <mesh geometry={RUG} material={MATERIALS.carpet} />
    <mesh geometry={CEILING} material={MATERIALS.ceiling} />
    <mesh geometry={LOUVERS} material={MATERIALS.wood} />
    <mesh geometry={CEILING_LIGHTS} material={MATERIALS.light} />
    <mesh geometry={PLASTER_WALLS} material={MATERIALS.plaster} />
    <mesh geometry={WOOD_WALLS} material={MATERIALS.plywood} />
    <mesh geometry={WALL_WASH} material={MATERIALS.wash} />
    <mesh geometry={DARK_TRIM} material={MATERIALS.painted} />
    <mesh geometry={COLUMN_PARTS} material={MATERIALS.painted} castShadow />
    <mesh geometry={METAL} material={MATERIALS.metal} />
    <mesh geometry={FRONT_FRAMES} material={MATERIALS.painted} />
    <mesh geometry={WINDOW_FRAMES} material={MATERIALS.painted} />

    <mesh geometry={WINDOW_GLASS} material={MATERIALS.windowGlass} />
    <mesh geometry={FRONT_GLASS} material={MATERIALS.frontGlass} />
    <mesh geometry={FILM_BAND} material={MATERIALS.film} />

    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider position={[0, -SLAB[1], 0]} args={SLAB} {...SMOOTH} />
      <CuboidCollider position={[0, height + SLAB[1], 0]} args={SLAB} {...SMOOTH} />
      <ArcColliders arcs={WALL_ARCS} />
      {Object.values(WALLS).map((angle) => (
        <CuboidCollider
          key={angle}
          position={at(ROOM_MIDDLE, angle, height / 2)}
          rotation={turnTo(angle)}
          args={[wallThickness / 2, height / 2, (glazing - front) / 2]}
          {...SMOOTH}
        />
      ))}
      {COLUMNS.map(({ angle, distance, radius }) => (
        <CylinderCollider
          key={`${angle},${distance}`}
          position={at(distance, angle, height / 2)}
          args={[height / 2, radius]}
          {...SMOOTH}
        />
      ))}
    </RigidBody>
  </>
)
