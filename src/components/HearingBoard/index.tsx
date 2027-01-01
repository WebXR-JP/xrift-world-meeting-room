import { Suspense } from 'react'
import { PlaneGeometry } from 'three'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import { BoardPanel, createPanel, PANEL_DEPTH } from '../BoardPanel'
import { Nearby } from '../Nearby'
import { BoardText } from './components/BoardText'
import { BOARD_COLORS, BOARD_HEIGHT, BOARD_WIDTH, PADDING } from './constants'

/** ふだんの大きさ。部屋の反対側の席からも読めるようにする */
const SCALE = 1.3

const PANEL = createPanel({
  width: BOARD_WIDTH,
  height: BOARD_HEIGHT,
  // 見出しの下の線
  details: [
    {
      geometry: new PlaneGeometry(BOARD_WIDTH - PADDING * 2, 0.004),
      color: BOARD_COLORS.line,
      position: [0, BOARD_HEIGHT / 2 - 0.27, PANEL_DEPTH + 0.003],
    },
  ],
})

interface Props {
  position: [number, number, number]
  /** 大きさ。近くで読む所に掛けるときは小さくする */
  scale?: number
  roomVoice: RoomVoice
}

/** だれの声が自分にどう聞こえるはずかを出すボード。見る人ごとに中身が違う */
export const HearingBoard = ({ position, scale = SCALE, roomVoice }: Props) => (
  <group position={position} scale={scale}>
    <BoardPanel panel={PANEL} />
    <Nearby>
      <Suspense fallback={null}>
        <BoardText roomVoice={roomVoice} />
      </Suspense>
    </Nearby>
  </group>
)
