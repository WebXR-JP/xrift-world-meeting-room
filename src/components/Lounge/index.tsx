import { ACCENTS, ROOM_MIDDLE, TOWER, WALLS, WINDOW_SIDE } from '../../constants'
import type { RoomVoice } from '../../hooks/useRoomVoice'
import { at, degrees } from '../../polar'
import { HearingBoard } from '../HearingBoard'
import { Plant } from '../Plant'
import { SofaSet } from '../SofaSet'
import { createSofaSet } from '../SofaSet/layout'
import { KEEP_SEPARATE } from '../StaticBatch'
import { WallMount } from '../WallMount'
import { XRiftLogo } from '../XRiftLogo'
import { NightSwitch } from './components/NightSwitch'
import { WindowCounter } from './components/WindowCounter'

/** 窓ぎわのカウンター席を背にしたソファ */
const SOFAS = createSofaSet({
  id: 'lounge',
  inner: TOWER.glazing - 3.85,
  sofas: [
    { from: degrees(149), to: degrees(174) },
    { from: degrees(186), to: degrees(211) },
  ],
  seatsPerSofa: 8,
  pillows: { 0: 'mustard', 5: 'teal', 9: 'rust', 14: 'blue' },
  tables: [
    { angle: degrees(155.4), stools: [ACCENTS.blue, ACCENTS.mustard] },
    { angle: degrees(167.6), stools: [ACCENTS.teal, ACCENTS.lavender] },
    { angle: degrees(192.4), stools: [ACCENTS.blue, ACCENTS.mustard] },
    { angle: degrees(204.6), stools: [ACCENTS.teal, ACCENTS.lavender] },
  ],
})

const PLANTS = [
  { position: at(WINDOW_SIDE, Math.PI), yaw: 0.6, scale: 1.1 },
  { position: at(WINDOW_SIDE, degrees(141)), yaw: 2.1, scale: 1.05 },
  { position: at(WINDOW_SIDE, degrees(219)), yaw: 4, scale: 0.95 },
]

interface Props {
  roomVoice: RoomVoice
  isNight: boolean
  onToggleNight: () => void
}

/** 窓に面した、だれでも使える場所。声は距離で変わる */
export const Lounge = ({ roomVoice, isNight, onToggleNight }: Props) => (
  <>
    <SofaSet set={SOFAS} />
    {PLANTS.map((plant) => (
      <Plant key={plant.yaw} {...plant} />
    ))}

    <WindowCounter />
    <NightSwitch isNight={isNight} onToggle={onToggleNight} />
    <WallMount angle={WALLS.stageEnd} side={1} distance={ROOM_MIDDLE}>
      <HearingBoard position={[0, 1.62, 0]} roomVoice={roomVoice} />
    </WallMount>
    <WallMount angle={WALLS.officeEnd} side={-1} distance={ROOM_MIDDLE}>
      {/* 夜は壁が暗くなるので、暗い背景用の白にする */}
      <group userData={KEEP_SEPARATE}>
        <XRiftLogo
          type="full"
          color={isNight ? 'white' : 'purple'}
          position={[0, 1.85, 0.01]}
          height={0.72}
        />
      </group>
    </WallMount>
  </>
)
