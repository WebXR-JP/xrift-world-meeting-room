import { PlaneGeometry } from 'three'
import { COLORS, SIGNALS } from '../../../../constants'
import { mergeParts, type Part } from '../../../../geometry'
import { createLettering } from '../../../../lettering'
import type { Room } from '../../../../rooms'

const WIDTH = 0.19
const LEFT = -WIDTH / 2

const getStatus = (headcount: number, isLocked: boolean) => {
  if (isLocked) return { text: `Locked  ${headcount}`, color: SIGNALS.locked }
  if (headcount > 0) return { text: `In use  ${headcount}`, color: SIGNALS.busy }
  return { text: 'Open', color: SIGNALS.free }
}

/** 番号・名前・いまの様子の文字と、様子を色で示す線 */
export const createSign = (room: Room, headcount: number, isLocked: boolean) => {
  const { text, color } = getStatus(headcount, isLocked)
  const letters: Part[] = [
    { geometry: createLettering(room.number, 0.1, 'bold'), y: 1.6 },
    { geometry: createLettering(room.name, 0.032), y: 1.525 },
    { geometry: createLettering(text, 0.021), y: 1.436 },
  ].map(({ geometry, y }) => ({ geometry, color: COLORS.signText, position: [LEFT, y, 0] }))
  const line: Part = { geometry: new PlaneGeometry(WIDTH, 0.01), color, position: [0, 1.482, 0] }
  return {
    letters: mergeParts(letters, { isPlain: true }),
    line: mergeParts([line], { isPlain: true }),
  }
}
