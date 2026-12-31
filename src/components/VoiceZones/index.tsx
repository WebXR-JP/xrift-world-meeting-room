import { type RoomZoneDefinition, useRoomZone } from '@xrift/world-components'
import { ROOM_ZONES } from '../../rooms'

const VoiceZone = (zone: RoomZoneDefinition) => {
  useRoomZone(zone)
  return null
}

/**
 * 声を区切る範囲を、1 つずつ XRift の部屋として登録する。見た目は何も出さない。
 * 中に入ると、声・チャット・画面共有が、同じ部屋の人だけに配られるようになる
 */
export const VoiceZones = () => ROOM_ZONES.map((zone) => <VoiceZone key={zone.id} {...zone} />)
