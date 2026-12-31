import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { Seat } from '@xrift/world-components'
import { MATERIALS } from '../../materials'
import { at } from '../../polar'
import { ArcColliders } from '../ArcColliders'
import { Stool } from '../Stool'
import { LAMP_SHADE } from './lamps'
import type { createSofaSet } from './layout'
import { PILLOW_CONTACT, PILLOW_PLACE, PILLOWS } from './pillows'
import { TABLE } from './tables'

/** 前の机に当たらない距離だけ、前へ降りる */
const EXIT_OFFSET = { forward: 0.7 }

interface Props {
  set: ReturnType<typeof createSofaSet>
}

/** 弧の形のソファと、丸机・丸椅子・ランプの一式 */
export const SofaSet = ({ set: { sofas, stools, tables, lamps, geometries } }: Props) => (
  <>
    <mesh geometry={geometries.sofas} material={MATERIALS.fabric} castShadow />
    <mesh geometry={geometries.tables} material={MATERIALS.wood} castShadow />
    <mesh geometry={geometries.contacts} material={MATERIALS.contact} />
    {lamps.map((position) => (
      <mesh
        key={position.join()}
        geometry={LAMP_SHADE}
        material={MATERIALS.lampShade}
        position={position}
      />
    ))}
    <mesh geometry={geometries.cords} material={MATERIALS.painted} />
    <mesh geometry={geometries.pools} material={MATERIALS.lampPool} />

    {sofas.map(({ collider, seats }) => (
      // 形のとおりに当たりを付けると、座面から背もたれへ歩いて登れてしまう。高い箱を並べる。
      // 席を同じ RigidBody に入れないと、手前の箱にさえぎられて、席を狙っても選べない
      <RigidBody key={collider.from} type="fixed" colliders={false}>
        <ArcColliders arcs={[collider]} />
        {seats.map(({ id, position, yaw, pillow }) => (
          <Seat
            key={id}
            id={id}
            position={position}
            rotation={[0, yaw, 0]}
            exitOffset={EXIT_OFFSET}
          >
            <mesh
              geometry={geometries.pad}
              material={MATERIALS.fabric}
              rotation={[0, Math.PI, 0]}
            />
            {pillow && (
              <>
                <mesh
                  geometry={PILLOWS[pillow]}
                  material={MATERIALS.fabric}
                  position={PILLOW_PLACE}
                  rotation={[0.24, 0, 0.1]}
                />
                <mesh geometry={PILLOW_CONTACT} material={MATERIALS.contact} />
              </>
            )}
          </Seat>
        ))}
      </RigidBody>
    ))}
    <RigidBody type="fixed" colliders={false}>
      {tables.map(({ angle, distance }) => (
        <CylinderCollider
          key={angle}
          position={at(distance, angle, TABLE.height / 2)}
          args={[TABLE.height / 2, TABLE.radius]}
          friction={0}
          restitution={0}
        />
      ))}
    </RigidBody>
    {stools.map((stool) => (
      <Stool key={stool.id} {...stool} />
    ))}
  </>
)
