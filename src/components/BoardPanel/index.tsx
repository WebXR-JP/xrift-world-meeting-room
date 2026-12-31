import { BoxGeometry, PlaneGeometry } from 'three'
import { COLORS } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { MATERIALS } from '../../materials'
import { BOARD_COLORS } from '../HearingBoard/constants'

const BEZEL = 0.012
export const PANEL_DEPTH = 0.03

interface PanelSize {
  width: number
  height: number
  /** 画面に引く線など、いつも同じもの */
  details?: Part[]
}

/** 壁に付けた、薄い画面。原点は壁に付く面の真ん中 */
export const createPanel = ({ width, height, details = [] }: PanelSize) => ({
  frame: mergeParts(
    [
      {
        geometry: new BoxGeometry(width + BEZEL * 2, height + BEZEL * 2, PANEL_DEPTH),
        color: COLORS.frame,
        position: [0, 0, PANEL_DEPTH / 2],
      },
    ],
    { isPlain: true },
  ),
  screen: mergeParts(
    [
      {
        geometry: new PlaneGeometry(width, height),
        color: BOARD_COLORS.background,
        position: [0, 0, PANEL_DEPTH + 0.001],
      },
      ...details,
    ],
    { isPlain: true },
  ),
})

interface Props {
  panel: ReturnType<typeof createPanel>
}

export const BoardPanel = ({ panel }: Props) => (
  <>
    <mesh geometry={panel.frame} material={MATERIALS.painted} castShadow />
    <mesh geometry={panel.screen} material={MATERIALS.sign} />
  </>
)
