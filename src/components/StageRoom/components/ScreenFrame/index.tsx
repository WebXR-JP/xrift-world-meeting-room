import { COLORS } from '../../../../constants'
import { type BoxItem, createBoxes } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'
import { SCREEN } from '../../constants'

const BAR = 0.035
/** 枠の内側を画面のふちに少しだけかぶせて、すき間を見せない */
const OVERLAP = 0.006
/** 枠は壁から画面の少し手前まで。画面を浮かせたすき間を横から見えないようにする */
const DEPTH = SCREEN.wallGap + 0.02
const HALF_WIDTH = SCREEN.width / 2 + BAR / 2 - OVERLAP
const HALF_HEIGHT = SCREEN.height / 2 + BAR / 2 - OVERLAP

const FRAME = createBoxes([
  ...[-1, 1].map(
    (side): BoxItem => ({
      position: [0, SCREEN.y + side * HALF_HEIGHT, DEPTH / 2],
      size: [HALF_WIDTH * 2 + BAR, BAR, DEPTH],
      color: COLORS.frame,
    }),
  ),
  ...[-1, 1].map(
    (side): BoxItem => ({
      position: [side * HALF_WIDTH, SCREEN.y, DEPTH / 2],
      size: [BAR, HALF_HEIGHT * 2 - BAR, DEPTH],
      color: COLORS.frame,
    }),
  ),
])

/**
 * スクリーンの縁。原点は、後ろの壁の床の真ん中。
 * 1 枚の板にして画面の真後ろに重ねると、斜めから見たときに画面とちらつく。
 * ScreenShareDisplay は映像がないとき、見る角度が浅いほど画面を奥へずらして描くため。
 * 4 本の枠にして、画面の真後ろには何も置かない
 */
export const ScreenFrame = () => <mesh geometry={FRAME} material={MATERIALS.painted} />
