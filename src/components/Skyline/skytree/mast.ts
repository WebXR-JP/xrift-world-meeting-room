import { SKYTREE } from '../constants'
import type { Quads } from '../quads'
import { RIM, STEEL, WARM, withGlow } from './paints'
import { addBands, type Band } from './shape'

const PALE_BLUE = '#6f9bff'
const PIPE = withGlow(STEEL, PALE_BLUE, 0.32)
const GRAY = withGlow({ ...RIM, color: '#9aa8b3' }, PALE_BLUE, 0.14)
const JOINT = withGlow({ ...RIM, color: '#667682' }, PALE_BLUE, 0.1)
const RING = withGlow(STEEL, '#eaf2ff', 0.95)

/** 輪で区切った節の、始まりの高さ */
const SECTIONS = [560, 571.6, 583.2, 594.8, 606.4]

/** 頂上のアンテナ塔。輪で区切った節が並び、先は杯のように開く */
export const addMast = (quads: Quads) =>
  addBands(quads, [
    [495, 10.6, 498, 10.6, withGlow(STEEL, WARM, 0.9)],
    [498, 3.4, 528, 3.1, PIPE],
    [528, 4.6, 558, 4.4, GRAY],
    ...[528, 543, 558].map((y): Band => [y - 0.8, 5.2, y + 0.8, 5.2, RING]),
    ...SECTIONS.flatMap((y): Band[] => [
      [y, 2.9, y + 2.6, 2.9, JOINT],
      [y + 2.6, 4, y + 10.2, 4, PIPE],
      [y + 10.2, 5, y + 11.6, 5, RING],
    ]),
    [618, 4.4, 622, 5.4, withGlow(STEEL, '#eaf2ff', 0.6)],
    [622, 5.4, 630, 7.6, withGlow(STEEL, '#eaf2ff', 0.75)],
    [630, 8.3, SKYTREE.height, 8.5, RING],
  ])
