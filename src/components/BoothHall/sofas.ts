import { BOOTH_HALL_MIDDLE } from '../../booths'
import { ACCENTS } from '../../constants'
import { degrees } from '../../polar'
import { createSofaSet } from '../SofaSet/layout'

const from = (angle: number) => BOOTH_HALL_MIDDLE + degrees(angle)

/** ボックス席の手前のソファ。真ん中は、入り口からボックス席へ通れるように空ける */
export const SOFAS = createSofaSet({
  id: 'booth-hall',
  inner: 16.5,
  sofas: [
    { from: from(-13), to: from(-3) },
    { from: from(3), to: from(13) },
  ],
  seatsPerSofa: 3,
  pillows: { 0: 'rust', 2: 'blue', 5: 'mustard' },
  tables: [
    { angle: from(-8), stools: [ACCENTS.mustard, ACCENTS.teal] },
    { angle: from(8), stools: [ACCENTS.blue, ACCENTS.rust] },
  ],
})
