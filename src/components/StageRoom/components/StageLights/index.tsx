import { useMemo } from 'react'
import { BoxGeometry, CylinderGeometry, Object3D } from 'three'
import { COLORS, STAGE, STAGE_FLOOR_Y, TOWER } from '../../../../constants'
import { mergeParts, type Part } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { ROWS } from '../../constants'
import { getSpan } from '../../outline'

type Vector = [number, number, number]

/** 壇の手前の天井に、壇と平行に渡したレール */
const TRACK = { x: -1, y: TOWER.height - 0.05, z: STAGE.depth + 1.1, length: 6.8 } as const
const LAMP_Y = TRACK.y - 0.13
const LAMPS_X = [-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => TRACK.x + x)
const LAMP_LENGTH = 0.2
/** 壇の中ほどへ向ける角度 */
const TILT = 0.95

const body = new CylinderGeometry(0.045, 0.055, LAMP_LENGTH, 18)
const lens = new CylinderGeometry(0.047, 0.047, 0.008, 18)
const arm = new CylinderGeometry(0.008, 0.008, 0.1, 6)

const FIXTURES = mergeParts(
  [
    {
      geometry: new BoxGeometry(TRACK.length, 0.03, 0.035),
      color: COLORS.frame,
      position: [TRACK.x, TRACK.y, TRACK.z],
    },
    ...LAMPS_X.flatMap((x) => [
      { geometry: arm, color: COLORS.frame, position: [x, TRACK.y - 0.06, TRACK.z] as Vector },
      {
        geometry: body,
        color: COLORS.frame,
        position: [x, LAMP_Y, TRACK.z] as Vector,
        rotation: [TILT, 0, 0] as Vector,
      },
    ]),
  ],
  { isPlain: true },
)

const LENS_OFFSET = LAMP_LENGTH / 2 + 0.003
/** 灯体の先の光と、客席の列に合わせた天井の線 */
const GLOWS = mergeParts(
  [
    ...LAMPS_X.map((x) => ({
      geometry: lens,
      color: COLORS.warmLight,
      position: [
        x,
        LAMP_Y - Math.cos(TILT) * LENS_OFFSET,
        TRACK.z - Math.sin(TILT) * LENS_OFFSET,
      ] as Vector,
      rotation: [TILT, 0, 0] as Vector,
    })),
    ...ROWS.map(({ z }): Part => {
      const { left, right } = getSpan(z)
      return {
        geometry: new BoxGeometry(right - left - 1.8, 0.022, 0.05),
        color: COLORS.light,
        position: [(left + right) / 2, TOWER.height - 0.001, z],
      }
    }),
  ],
  { isPlain: true },
)

/** 壇を照らす照明。実際に照らすのは 1 灯だけにして、影も落とさない（重くしないため） */
export const StageLights = () => {
  const target = useMemo(() => new Object3D(), [])

  return (
    <>
      <mesh geometry={FIXTURES} material={MATERIALS.painted} />
      <mesh geometry={GLOWS} material={MATERIALS.light} />
      <primitive object={target} position={[-0.4, STAGE_FLOOR_Y + 0.4, 2.4]} />
      <spotLight
        position={[-0.4, LAMP_Y, TRACK.z]}
        target={target}
        color={COLORS.warmLight}
        intensity={62}
        angle={0.95}
        penumbra={1}
        distance={16}
      />
    </>
  )
}
