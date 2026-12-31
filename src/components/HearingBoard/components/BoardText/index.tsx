import { Text } from '@react-three/drei'
import type { RoomVoice } from '../../../../hooks/useRoomVoice'
import { getPlaceName } from '../../../../rooms'
import { PANEL_DEPTH } from '../../../BoardPanel'
import {
  BOARD_COLORS,
  BOARD_HEIGHT,
  BOARD_WIDTH,
  MAX_ROWS,
  PADDING,
  ROW_HEIGHT,
} from '../../constants'
import { getColumns } from '../../utils'

const TOP = BOARD_HEIGHT / 2
const LEFT = -BOARD_WIDTH / 2 + PADDING
const TITLE_Y = TOP - 0.16
const FIRST_ROW_Y = TOP - 0.37
const NAME_WIDTH = 0.84
const FONT_SIZE = 0.07

/** 行の高さを文字の大きさの何倍にするか */
const LINE_HEIGHT = ROW_HEIGHT / FONT_SIZE
/** 長い名前が隣の列に重ならないよう、列の幅で切る */
const NAME_CLIP: [number, number, number, number] = [0, -BOARD_HEIGHT, NAME_WIDTH, BOARD_HEIGHT]

interface Props {
  roomVoice: RoomVoice
}

/** ボードの文字。人が増えても描く回数が増えないよう、行ごとではなく列ごとにまとめる */
export const BoardText = ({ roomVoice: { myPlace, hearings } }: Props) => {
  const rows = hearings.slice(0, MAX_ROWS)
  const hiddenCount = hearings.length - rows.length
  const { names, places, labels, labelColors } = getColumns(rows)
  const middleY = FIRST_ROW_Y - ((rows.length - 1) / 2) * ROW_HEIGHT

  return (
    <group position={[0, 0, PANEL_DEPTH + 0.003]}>
      <Text position={[LEFT, TITLE_Y, 0]} fontSize={0.09} color={BOARD_COLORS.text} anchorX="left">
        聞こえ方
      </Text>
      <Text
        position={[-LEFT, TITLE_Y, 0]}
        fontSize={0.066}
        color={BOARD_COLORS.subText}
        anchorX="right"
      >
        {`あなたは ${getPlaceName(myPlace)}`}
      </Text>
      {rows.length === 0 ? (
        <Text
          position={[LEFT, FIRST_ROW_Y, 0]}
          fontSize={FONT_SIZE}
          color={BOARD_COLORS.subText}
          anchorX="left"
        >
          ほかに人がいません
        </Text>
      ) : (
        <>
          <Text
            position={[LEFT, middleY, 0]}
            fontSize={FONT_SIZE}
            lineHeight={LINE_HEIGHT}
            color={BOARD_COLORS.text}
            anchorX="left"
            whiteSpace="nowrap"
            clipRect={NAME_CLIP}
          >
            {names}
          </Text>
          <Text
            position={[LEFT + NAME_WIDTH + 0.08, middleY, 0]}
            fontSize={FONT_SIZE}
            lineHeight={LINE_HEIGHT}
            color={BOARD_COLORS.subText}
            anchorX="left"
          >
            {places}
          </Text>
          {/* colorRanges は troika の機能で、drei の型には無い */}
          <Text
            position={[-LEFT, middleY, 0]}
            fontSize={FONT_SIZE}
            lineHeight={LINE_HEIGHT}
            {...{ colorRanges: labelColors }}
            anchorX="right"
            textAlign="right"
          >
            {labels}
          </Text>
        </>
      )}
      {hiddenCount > 0 && (
        <Text
          position={[LEFT, FIRST_ROW_Y - MAX_ROWS * ROW_HEIGHT, 0]}
          fontSize={0.06}
          color={BOARD_COLORS.subText}
          anchorX="left"
        >
          {`ほか ${hiddenCount} 人`}
        </Text>
      )}
    </group>
  )
}
