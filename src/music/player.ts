import { FileLoader } from 'three'
import { getFilePosition, LOOP } from './mix'

export type TrackName = 'day' | 'night'

const FILES: Record<TrackName, string> = { day: 'music-day.mp3', night: 'music-night.mp3' }

/** 高い音の少ない曲なので、ふつうの半分の細かさで持つ。そのままだと 1 曲で 50MB ほど使う */
const SAMPLE_RATE = 24000

/** 曲が入れ替わる速さ（秒）。この 3 倍ほどで入れ替わり、窓の外が暮れきるのとそろう */
const CROSSFADE = 0.8
/** 部屋を出入りしたときに、音の大きさが変わる速さ（秒） */
const VOLUME_FADE = 0.4

interface Props {
  context: BaseAudioContext
  destination: AudioNode
  baseUrl: string
}

/**
 * 昼と夜の曲を鳴らす。
 * 同じ曲の別アレンジなので、2 つを同じ位置で鳴らしたまま大きさだけを入れ替えると、曲の途中でも自然に移り変わる
 */
export const createMusicPlayer = ({ context, destination, baseUrl }: Props) => {
  const output = context.createGain()
  output.gain.value = 0
  output.connect(destination)

  const buffers = new Map<TrackName, Promise<AudioBuffer>>()
  const tracks = new Map<TrackName, { source: AudioBufferSourceNode; gain: GainNode }>()
  let current: TrackName | null = null
  let startedAt: number | null = null
  let isStopped = false

  const load = async (name: TrackName) => {
    const loader = new FileLoader().setResponseType('arraybuffer')
    const data = (await loader.loadAsync(`${baseUrl}${FILES[name]}`)) as ArrayBuffer
    return new OfflineAudioContext(2, 1, SAMPLE_RATE).decodeAudioData(data)
  }

  const start = (buffer: AudioBuffer) => {
    startedAt ??= context.currentTime
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopStart = LOOP.start
    source.loopEnd = LOOP.end
    const gain = context.createGain()
    gain.gain.value = 0
    source.connect(gain).connect(output)
    // 後から始める曲も、いま鳴っている曲と同じ小節から鳴らす
    source.start(context.currentTime, getFilePosition(context.currentTime - startedAt))
    return { source, gain }
  }

  /** 曲を選ぶ。もう片方の曲は、初めて選ばれたときに読む。読めるまでは、いまの曲を鳴らし続ける */
  const play = async (name: TrackName) => {
    current = name
    const loading = buffers.get(name) ?? load(name)
    buffers.set(name, loading)
    try {
      const buffer = await loading
      // 読んでいる間に、退出したりスイッチが戻されたりすることがある
      if (isStopped || current !== name) return
      if (!tracks.has(name)) tracks.set(name, start(buffer))
    } catch (error) {
      // 次に選ばれたときに読み直す
      buffers.delete(name)
      console.warn('BGM を読み込めませんでした', error)
      return
    }
    for (const [trackName, { gain }] of tracks) {
      gain.gain.setTargetAtTime(trackName === name ? 1 : 0, context.currentTime, CROSSFADE)
    }
  }

  const setVolume = (volume: number) => {
    output.gain.setTargetAtTime(volume, context.currentTime, VOLUME_FADE)
  }

  const stop = () => {
    isStopped = true
    for (const { source } of tracks.values()) source.stop()
    output.disconnect()
  }

  return { play, setVolume, stop }
}

export type MusicPlayer = ReturnType<typeof createMusicPlayer>
