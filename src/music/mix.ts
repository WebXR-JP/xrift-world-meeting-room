import type { Place } from '../rooms'

/** ひと回りの長さ。90 BPM で 48 小節。昼と夜の曲は、長さも拍もそろっている */
const LOOP_SECONDS = 128
/**
 * ファイルの頭と終わりには、曲の終わりと頭を 0.25 秒ずつ足してある。
 * MP3 は前後に短い無音が入るので、くり返す範囲をその内側に取り、つなぎ目で途切れないようにする
 */
const MARGIN_SECONDS = 0.25

export const LOOP = { start: MARGIN_SECONDS, end: MARGIN_SECONDS + LOOP_SECONDS } as const

/** 鳴らし始めてからの秒数が、ファイルのどこにあたるか */
export const getFilePosition = (elapsed: number): number => LOOP.start + (elapsed % LOOP_SECONDS)

/** 会話のうしろで小さく鳴る大きさ */
export const MUSIC_VOLUME = 0.07

/** その場所での曲の大きさ。声が主役の会議室と発表ステージでは流さない */
export const getMusicVolume = ({ area }: Place): number =>
  !area || area.hasMusic ? MUSIC_VOLUME : 0
