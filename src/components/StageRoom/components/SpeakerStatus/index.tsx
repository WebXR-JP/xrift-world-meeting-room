import { Text } from '@react-three/drei'
import { Suspense } from 'react'
import { type Place, reachesArea, STAGE_ROOM } from '../../../../rooms'
import { BoardPanel, createPanel, PANEL_DEPTH } from '../../../BoardPanel'
import { BOARD_COLORS } from '../../../HearingBoard/constants'

const WIDTH = 1.3
const HEIGHT = 0.44
const LEFT = -WIDTH / 2 + 0.1
const PANEL = createPanel({ width: WIDTH, height: HEIGHT })

const REACHES = { text: '全員に届く', color: BOARD_COLORS.audible } as const
const SILENT = { text: '届かない', color: BOARD_COLORS.silent } as const
const OUTSIDE = { text: STAGE_ROOM.name, color: BOARD_COLORS.subText } as const

interface Props {
  myPlace: Place
  hearsAudience: boolean
}

const getStatus = (myPlace: Place, hearsAudience: boolean) => {
  if (myPlace.area?.id !== STAGE_ROOM.id) return OUTSIDE
  return reachesArea(myPlace, hearsAudience) ? REACHES : SILENT
}

/** 自分の声が部屋の全員に届くかを、客席から見えるところに出す。見る人ごとに中身が違う */
export const SpeakerStatus = ({ myPlace, hearsAudience }: Props) => {
  const { text, color } = getStatus(myPlace, hearsAudience)

  return (
    <>
      <BoardPanel panel={PANEL} />
      <Suspense fallback={null}>
        <group position={[0, 0, PANEL_DEPTH + 0.004]}>
          <Text
            position={[LEFT, 0.115, 0]}
            fontSize={0.065}
            color={BOARD_COLORS.subText}
            anchorX="left"
          >
            あなたの声
          </Text>
          <mesh position={[LEFT + 0.035, -0.055, 0]}>
            <circleGeometry args={[0.034, 24]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <Text position={[LEFT + 0.115, -0.055, 0]} fontSize={0.13} color={color} anchorX="left">
            {text}
          </Text>
        </group>
      </Suspense>
    </>
  )
}
