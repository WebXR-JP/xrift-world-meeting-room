import type { RoomZoneDefinition } from '@xrift/world-components'
import { BOOTHS } from './booths'
import { DOOR, STAGE, TOWER, WALLS } from './constants'
import type { Entrance } from './entrance'
import { toHall } from './hall'
import { toPolar } from './polar'

/** 扇形の範囲。時計回りに from から to まで */
export interface Sector {
  from: number
  to: number
}

/**
 * 声を区切る範囲。壁で囲まれた部屋か、壁の無いボックス席。
 * 範囲どうしを分けるのは useRoomZone（ROOM_ZONES）。id と label のほかの設定は、中での聞こえ方を決める
 */
export interface VoiceArea {
  /** useRoomZone にも渡すので、英数字と - _ の 32 文字まで */
  id: string
  /** ボードに出す名前 */
  label: string
  /** 中でも、声を距離で変える。机の近い人どうしだけで話せるようにする */
  fadesWithDistance?: boolean
  /** 中でも BGM を流す */
  hasMusic?: boolean
  /** 壇がある。客席の声のスイッチがオフの間、話せるのは壇上の人とマイクを持った人だけ */
  hasStage?: boolean
}

/** 廊下のガラスから窓までの、扇形の部屋 */
export interface Room extends VoiceArea, Sector {
  /** 入り口に出す番号と名前 */
  number: string
  name: string
  /** 床の色。床の色が変わるところを、声の境目にしている */
  color: string
  entrance: Entrance
}

/** 居場所。声を区切らない所（受付・廊下・ラウンジ・ボックス席の間の通路）では area が null */
export interface Place {
  area: VoiceArea | null
  onStage: boolean
  /** 発表ステージの部屋で、客席用のマイクを持っている。ほかの部屋へ持ち出している間は false */
  hasMic: boolean
}

export const MEETING_ROOMS: readonly Room[] = [
  {
    id: 'a',
    label: '01 Meeting',
    number: '01',
    name: 'Meeting',
    color: '#5b665e',
    entrance: { angle: WALLS.meetingStart + DOOR.fromWall, side: -1 },
    from: WALLS.meetingStart,
    to: WALLS.middle,
  },
  {
    id: 'b',
    label: '02 Meeting',
    number: '02',
    name: 'Meeting',
    color: '#77695f',
    entrance: { angle: WALLS.stageStart - DOOR.fromWall, side: 1 },
    from: WALLS.middle,
    to: WALLS.stageStart,
  },
]

export const STAGE_ROOM: Room = {
  id: 'stage',
  label: 'Stage',
  number: '03',
  name: 'Stage',
  color: '#4c5564',
  entrance: { angle: WALLS.stageStart + DOOR.fromWall, side: -1 },
  from: WALLS.stageStart,
  to: WALLS.stageEnd,
  hasStage: true,
}

export const OFFICE_ROOM: Room = {
  id: 'office',
  label: '04 Work',
  number: '04',
  name: 'Work',
  color: '#706d68',
  entrance: { angle: WALLS.officeStart - DOOR.fromWall, side: 1 },
  from: WALLS.officeEnd,
  to: WALLS.officeStart,
  fadesWithDistance: true,
  hasMusic: true,
}

export const ROOMS: readonly Room[] = [...MEETING_ROOMS, STAGE_ROOM, OFFICE_ROOM]

export const LOBBY: Place = { area: null, onStage: false, hasMic: false }

const isBetween = ({ from, to }: Sector, angle: number) => angle > from && angle < to

/** その位置がどこか。声を区切らない所と、位置がまだ分からない人はロビー */
export const findPlace = (
  position: { x: number; z: number } | undefined,
  isHoldingMic = false,
): Place => {
  if (!position) return LOBBY
  const { radius, angle } = toPolar(position)
  if (radius <= TOWER.front || radius >= TOWER.glazing) return LOBBY
  const area =
    ROOMS.find((room) => isBetween(room, angle)) ??
    BOOTHS.find((booth) => isBetween(booth, angle) && radius > booth.inner && radius < booth.outer)
  if (!area) return LOBBY
  if (!area.hasStage) return { area, onStage: false, hasMic: false }
  return { area, onStage: toHall(position).z < STAGE.depth, hasMic: isHoldingMic }
}

const toRoomZone = (id: string, name: string): RoomZoneDefinition => ({
  id,
  name,
  contains: (position) => findPlace(position).area?.id === id,
})

/**
 * useRoomZone で登録する部屋。境目の決まりを 2 つ作らないよう、中かどうかは findPlace で決める。
 * 高さは見ないので、座って足元が床より下がっても、部屋から外れない。
 * XRift のチャットや参加者一覧に出る名前は、入り口の表示（番号と名前）とそろえる
 */
export const ROOM_ZONES: readonly RoomZoneDefinition[] = [
  ...ROOMS.map(({ id, number, name }) => toRoomZone(id, `${number} ${name}`)),
  ...BOOTHS.map(({ id, label }) => toRoomZone(id, label)),
]

/**
 * その場所の声は、同じ範囲の全員に届くか。
 * 壇のある部屋で、マイクを持っていない客席の人だけは、客席の声のスイッチ（hearsAudience）で決まる
 */
export const reachesArea = ({ area, onStage, hasMic }: Place, hearsAudience: boolean): boolean =>
  !area?.hasStage || onStage || hasMic || hearsAudience

/**
 * 相手の声を、自分にどの大きさで聞かせるか。
 * undefined は上書きしない（XRift のふだんの、距離で変わる聞こえ方）
 */
export const decideVolume = (
  mine: Place,
  theirs: Place,
  hearsAudience: boolean,
): number | undefined => {
  // 部屋や席が違えば、声はもともと配られない。それでも 0 にするのは、ボードがこの値を見て「聞こえない」と出すため
  if (mine.area?.id !== theirs.area?.id) return 0
  if (!reachesArea(theirs, hearsAudience)) return 0
  // 2 人ともロビーか、2 人とも執務室
  if (!mine.area || mine.area.fadesWithDistance) return undefined
  // 同じ部屋か席なら、離れていてもはっきり聞こえる
  return 1
}

/** ボードに出す居場所の名前。入り口の表示とそろえる */
export const getPlaceName = ({ area, onStage, hasMic }: Place): string => {
  if (!area) return 'Lobby'
  if (!area.hasStage) return area.label
  if (onStage) return `${area.label}・壇上`
  return `${area.label}・${hasMic ? 'マイク' : '客席'}`
}
