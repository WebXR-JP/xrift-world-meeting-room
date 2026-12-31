import { useFrame } from '@react-three/fiber'
import { useServerClock } from '@xrift/world-components'
import { useLayoutEffect, useRef } from 'react'
import { BoxGeometry, Color, DynamicDrawUsage, Euler, type InstancedMesh, Matrix4 } from 'three'
import { CLOCKS, getHandAngles, toLocalTime } from '../../clocks'
import { mergeParts } from '../../geometry'
import { MATERIALS } from '../../materials'
import { KEEP_SEPARATE } from '../StaticBatch'
import { createDial, createDialShadow, getHandsZ, LOOKS } from './dial'

const DIALS = CLOCKS.map((clock) => ({
  id: clock.position.join(),
  position: clock.position,
  yaw: clock.yaw,
  geometry: createDial(clock),
  shadow: LOOKS[clock.look].rim ? createDialShadow(clock.radius) : null,
}))

/** 針の長さと幅は、文字盤の半径を 1 とする。z は、どの針も重ならないようにずらす高さ */
const HANDS = [
  { name: 'hour', color: 'ink', length: 0.66, width: 0.055, z: 0.004 },
  { name: 'minute', color: 'ink', length: 0.96, width: 0.036, z: 0.007 },
  { name: 'second', color: 'second', length: 1.04, width: 0.016, z: 0.01 },
] as const
/** 長さのうち、軸より後ろへ出る分 */
const TAIL = 0.17
const HAND = mergeParts(
  [{ geometry: new BoxGeometry(1, 1, 0.002).translate(0, 0.5 - TAIL, 0), color: '#ffffff' }],
  { isPlain: true },
)

/** 全部の時計の針。時計の数 × 3 本ある */
const HAND_ITEMS = CLOCKS.flatMap(({ position, yaw, radius, look }) => {
  const place = new Matrix4().makeRotationFromEuler(new Euler(0, yaw, 0)).setPosition(...position)
  return HANDS.map(({ name, color, length, width, z }) => ({
    name,
    color: new Color(LOOKS[look][color]),
    place: place.clone().multiply(new Matrix4().makeTranslation(0, 0, getHandsZ(look) + z)),
    size: new Matrix4().makeScale(width * radius * LOOKS[look].weight, length * radius, 1),
  }))
})
const matrix = new Matrix4()
const turn = new Matrix4()

/** 壁の時計。針は全部まとめて 1 回で描き、文字盤は動かないので StaticBatch に任せる */
export const Clocks = () => {
  const handsRef = useRef<InstancedMesh>(null)
  const { now } = useServerClock()

  useLayoutEffect(() => {
    const hands = handsRef.current
    if (!hands) return
    hands.instanceMatrix.setUsage(DynamicDrawUsage)
    HAND_ITEMS.forEach(({ color }, index) => {
      hands.setColorAt(index, color)
    })
  }, [])

  useFrame(() => {
    const hands = handsRef.current
    if (!hands) return
    const angles = getHandAngles(toLocalTime(now()))
    HAND_ITEMS.forEach(({ name, place, size }, index) => {
      turn.makeRotationZ(-angles[name])
      hands.setMatrixAt(index, matrix.copy(place).multiply(turn).multiply(size))
    })
    hands.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      {DIALS.map(({ id, position, yaw, geometry, shadow }) => (
        <group key={id} position={position} rotation={[0, yaw, 0]}>
          <mesh geometry={geometry} material={MATERIALS.painted} />
          {shadow && <mesh geometry={shadow} material={MATERIALS.contact} />}
        </group>
      ))}
      {/* 建物のあちこちにあるので、視界に入るかどうかは調べない */}
      <instancedMesh
        ref={handsRef}
        args={[HAND, MATERIALS.painted, HAND_ITEMS.length]}
        frustumCulled={false}
        userData={KEEP_SEPARATE}
      />
    </>
  )
}
