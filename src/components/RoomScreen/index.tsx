import { ScreenShareDisplay, useXRift } from '@xrift/world-components'
import { Suspense } from 'react'
import { COLORS } from '../../constants'
import { type BoxItem, createBoxes } from '../../geometry'
import { MATERIALS } from '../../materials'
import { BOARD_COLORS } from '../HearingBoard/constants'

/** 枠の内側を画面のふちに少しだけかぶせて、すき間を見せない */
const OVERLAP = 0.006
/** 枠の中の壁に付ける板の厚み */
const BACKING = 0.004

interface ScreenSize {
  width: number
  height: number
  /** 画面の真ん中の高さ */
  y: number
  /** 後ろの壁から画面までのすき間 */
  wallGap: number
  /** 枠の太さ */
  bar: number
  /**
   * 枠の中の壁に、黒い板を付けるか。16:9 でない画面を映すと、余った所から後ろの壁が見えるため、
   * 明るい壁に掛けるときに付ける。画面から 7cm 以上離れた壁なら、画面とちらつかない
   */
  hasBacking?: boolean
}

/**
 * 画面の大きさに合わせた縁。原点は、後ろの壁の床の真ん中。
 * 1 枚の板にして画面の真後ろに重ねると、斜めから見たときに画面とちらつく。
 * ScreenShareDisplay は映像がないとき、見る角度が浅いほど画面を奥へずらして描くため。
 * 4 本の枠にして、画面のすぐ後ろには何も置かない
 */
export const createScreen = ({ width, height, y, wallGap, bar, hasBacking }: ScreenSize) => {
  // 枠は壁から画面の少し手前まで。画面を浮かせたすき間を横から見えないようにする
  const depth = wallGap + 0.02
  const halfWidth = width / 2 + bar / 2 - OVERLAP
  const halfHeight = height / 2 + bar / 2 - OVERLAP
  const position: [number, number, number] = [0, y, wallGap]
  const backing: BoxItem = {
    position: [0, y, BACKING / 2],
    size: [width, height, BACKING],
    color: BOARD_COLORS.background,
  }

  return {
    width,
    position,
    frame: createBoxes([
      ...(hasBacking ? [backing] : []),
      ...[-1, 1].map(
        (side): BoxItem => ({
          position: [0, y + side * halfHeight, depth / 2],
          size: [halfWidth * 2 + bar, bar, depth],
          color: COLORS.frame,
        }),
      ),
      ...[-1, 1].map(
        (side): BoxItem => ({
          position: [side * halfWidth, y, depth / 2],
          size: [bar, halfHeight * 2 - bar, depth],
          color: COLORS.frame,
        }),
      ),
    ]),
  }
}

interface Props {
  screen: ReturnType<typeof createScreen>
  id: string
  /** 置いた部屋の id。useRoomZone に登録したもの */
  roomId: string
  /** ふだん出しておく、public の 16:9 の画像 */
  image: string
}

/**
 * 部屋の画面共有のスクリーン。共有した画面が映るのも、操作できるのも、その部屋にいる人だけ。
 * だれも共有していない間と、部屋の外から見たときは、ふだんの画像を出す
 */
export const RoomScreen = ({ screen, id, roomId, image }: Props) => {
  const { baseUrl } = useXRift()

  return (
    <>
      <mesh geometry={screen.frame} material={MATERIALS.painted} />
      <Suspense fallback={null}>
        <ScreenShareDisplay
          id={id}
          roomZoneId={roomId}
          position={screen.position}
          width={screen.width}
          placeholderImageUrl={`${baseUrl}${image}`}
        />
      </Suspense>
    </>
  )
}
