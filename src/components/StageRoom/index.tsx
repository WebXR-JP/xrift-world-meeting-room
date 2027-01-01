import type { GrabHoldEvent } from '@xrift/world-components'
import { ACCENTS, ROOM_MIDDLE, STAGE_FLOOR_Y, WALLS, WINDOW_SIDE } from '../../constants'
import { fromHall, HALL } from '../../hall'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import { at, degrees, lookFrom } from '../../polar'
import { STAGE_ROOM } from '../../rooms'
import { Chair } from '../Chair'
import { HearingBoard } from '../HearingBoard'
import { Plant } from '../Plant'
import { createScreen, RoomScreen } from '../RoomScreen'
import { WallMount } from '../WallMount'
import { XRiftLogo } from '../XRiftLogo'
import { Podium } from './components/Podium'
import { SideSlats } from './components/SideSlats'
import { SpeakerStatus } from './components/SpeakerStatus'
import { StageDeck } from './components/StageDeck'
import { StageLights } from './components/StageLights'
import { StageMic } from './components/StageMic'
import { ROWS, SCREEN, SEATS_X } from './constants'

/** 壇の後ろのスクリーン */
const STAGE_SCREEN = createScreen(SCREEN)

/** 客席の椅子を向ける先。スクリーンと登壇者の間 */
const FOCUS = fromHall(-0.2, 1.2)

const AUDIENCE = ROWS.flatMap(({ z, x, y }, row) =>
  SEATS_X.map((seatX, column) => {
    const position = fromHall(x + seatX, z, y)
    return {
      id: `stage-audience-${row}-${column}`,
      position,
      yaw: lookFrom(position, FOCUS),
      // まばらに色を混ぜる
      color: (row * 5 + column * 2) % 7 === 0 ? '#8592a8' : '#50545b',
    }
  }),
)

/** 登壇者が並んで話すための椅子。スクリーンにかぶらず、右端の席からも横の壁に隠れない所に置く */
const SPEAKERS = [fromHall(3, 2, STAGE_FLOOR_Y), fromHall(2.8, 3.1, STAGE_FLOOR_Y)].map(
  (position) => ({ position, yaw: lookFrom(position, fromHall(-0.2, 10)) }),
)

interface Props {
  roomVoice: RoomVoice
  /** マイクを持っていない客席の人の声も、部屋の全員に届けているか */
  hearsAudience: boolean
  onToggleAudience: () => void
  onMicGrab: (event: GrabHoldEvent) => void
  onMicRelease: (event: GrabHoldEvent) => void
}

/** 発表ステージ。客席の声をオフにすると、壇上の人と、客席でマイクを持った人の声だけが部屋の全員に届く */
export const StageRoom = ({
  roomVoice,
  hearsAudience,
  onToggleAudience,
  onMicGrab,
  onMicRelease,
}: Props) => (
  <>
    <group position={HALL.origin} rotation={[0, HALL.yaw, 0]}>
      <StageDeck />
      <StageLights />
      <Podium
        position={[-3.6, STAGE_FLOOR_Y, 4.3]}
        isEnabled={roomVoice.myPlace.onStage}
        hearsAudience={hearsAudience}
        onToggleAudience={onToggleAudience}
      />
      <RoomScreen
        screen={STAGE_SCREEN}
        id="stage-screen"
        roomId={STAGE_ROOM.id}
        image="stage-screen.jpg"
      />
      <XRiftLogo type="full" color="white" position={[-3.85, 3.15, 0.055]} height={0.25} />
      <group position={[-3.85, 2.56, 0.05]} scale={1.2}>
        <SpeakerStatus myPlace={roomVoice.myPlace} hearsAudience={hearsAudience} />
      </group>
    </group>

    {/* 客席用のマイク。どの席からも手が届くよう、客席の真ん中の通路の先に立てる */}
    <StageMic
      position={fromHall(ROWS[0].x, 7.8)}
      yaw={HALL.yaw}
      isLive={[roomVoice.myPlace, ...roomVoice.hearings.map(({ place }) => place)].some(
        ({ hasMic }) => hasMic,
      )}
      onGrab={onMicGrab}
      onRelease={onMicRelease}
    />
    {SPEAKERS.map((speaker, index) => (
      <Chair key={speaker.yaw} id={`stage-speaker-${index}`} {...speaker} color={ACCENTS.mustard} />
    ))}
    {AUDIENCE.map((chair) => (
      <Chair key={chair.id} {...chair} />
    ))}

    <Plant position={at(WINDOW_SIDE, degrees(45))} yaw={1.2} />
    <SideSlats />
    <WallMount angle={WALLS.stageStart} side={1} distance={ROOM_MIDDLE + 1.4}>
      <HearingBoard position={[0, 1.62, 0]} roomVoice={roomVoice} />
    </WallMount>
  </>
)
