import { useEffect, useMemo } from 'react'
import { createCurvedPanel } from '../../../../arcs'
import { TOWER } from '../../../../constants'
import { GLASS_LAYERS, getFront } from '../../../../fronts'
import type { Room } from '../../../../rooms'
import { GLOSS_MAP } from '../../../../surfaces'

const RANGE = { bottom: 0.09, top: TOWER.height - 0.06 } as const

interface Props {
  room: Room
}

/**
 * ガラスに重ねるマジックミラー。廊下からは少しつやのある黒い壁に見え、部屋の中からは外が見える。
 * 面は裏から見ると描かれないので、廊下へ向けて重ねるだけで片側だけ見えるようになる
 */
export const OneWayMirror = ({ room }: Props) => {
  const { outside, inside } = useMemo(() => {
    const { glass } = getFront(room)
    return {
      outside: createCurvedPanel({ ...glass, ...RANGE, radius: TOWER.front - GLASS_LAYERS.mirror }),
      inside: createCurvedPanel({
        ...glass,
        ...RANGE,
        radius: TOWER.front + GLASS_LAYERS.mirror,
        isFacingOut: true,
      }),
    }
  }, [room])
  useEffect(
    () => () => {
      outside.dispose()
      inside.dispose()
    },
    [outside, inside],
  )

  return (
    <>
      <mesh geometry={outside}>
        <meshStandardMaterial
          color="#22262a"
          roughness={0.25}
          envMap={GLOSS_MAP}
          envMapIntensity={5}
          // 暗いところの明るさの変わり目に、縞を出さない
          dithering
        />
      </mesh>
      {/* 中の人にも効いていると分かるよう、内側から見たガラスを少し暗くする */}
      <mesh geometry={inside}>
        <meshBasicMaterial color="#1c2a30" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </>
  )
}
