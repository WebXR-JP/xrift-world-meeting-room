import { SpawnPoint } from '@xrift/world-components'
import { BoothHall } from './components/BoothHall'
import { Clocks } from './components/Clocks'
import { Lighting } from './components/Lighting'
import { Lounge } from './components/Lounge'
import { MeetingRoom } from './components/MeetingRoom'
import { OfficeRoom } from './components/OfficeRoom'
import { Planters } from './components/Planters'
import { RoomEntrance } from './components/RoomEntrance'
import { Rotunda } from './components/Rotunda'
import { Skyline } from './components/Skyline'
import { StageRoom } from './components/StageRoom'
import { StaticBatch } from './components/StaticBatch'
import { Tower } from './components/Tower'
import { VoiceZones } from './components/VoiceZones'
import { useAudienceVoice } from './hooks/useAudienceVoice'
import { useFootsteps } from './hooks/useFootsteps'
import { useMusic } from './hooks/useMusic'
import { useNightView } from './hooks/useNightView'
import { useRoomVoice } from './hooks/useRoomVoice'
import { useStageMic } from './hooks/useStageMic'
import { MEETING_ROOMS, ROOMS } from './rooms'

/**
 * 声の届く範囲を試すワールド。
 * 部屋とボックス席は、VoiceZones で声・チャット・画面共有ごと分ける。ボックス席は壁が無くても、席ごとに分かれる。
 * 同じ部屋の中での聞こえ方は、useRoomVoice で決める。会議室とボックス席では、離れていてもはっきり聞こえる。
 * 発表ステージでは、客席の声をオフにすると壇上の人とマイクを持った人の声だけが全員に届き、執務室では近い人どうしだけで聞こえる
 */
export const World = () => {
  const { holderId, handleGrab, handleRelease } = useStageMic()
  const { hearsAudience, toggleAudience } = useAudienceVoice()
  const roomVoice = useRoomVoice({ micHolderId: holderId, hearsAudience })
  const { isNight, toggleNight } = useNightView()
  useMusic({ isNight, place: roomVoice.myPlace })
  useFootsteps()

  return (
    <>
      <VoiceZones />
      <Skyline isNight={isNight} />
      <Lighting isNight={isNight}>
        <StaticBatch>
          <Tower />
          <Rotunda />
          <Planters />
          <Clocks />
          {ROOMS.map((room) => (
            <RoomEntrance key={room.id} room={room} roomVoice={roomVoice} />
          ))}
          <StaticBatch isRoom>
            <Lounge roomVoice={roomVoice} isNight={isNight} onToggleNight={toggleNight} />
          </StaticBatch>
          {MEETING_ROOMS.map((room) => (
            <StaticBatch key={room.id} isRoom>
              <MeetingRoom room={room} roomVoice={roomVoice} />
            </StaticBatch>
          ))}
          <StaticBatch isRoom>
            <StageRoom
              roomVoice={roomVoice}
              hearsAudience={hearsAudience}
              onToggleAudience={toggleAudience}
              onMicGrab={handleGrab}
              onMicRelease={handleRelease}
            />
          </StaticBatch>
          <StaticBatch isRoom>
            <OfficeRoom roomVoice={roomVoice} />
          </StaticBatch>
          <StaticBatch isRoom>
            <BoothHall roomVoice={roomVoice} />
          </StaticBatch>
        </StaticBatch>
      </Lighting>
      {/* 円い受付の手前側。正面にロゴが見える */}
      <SpawnPoint position={[0, 0, 5]} />
    </>
  )
}
