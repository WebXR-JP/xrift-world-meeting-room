import { at } from '../../../polar'
import { GROUND_Y, SKYTREE } from '../constants'
import type { Lights } from '../lights'
import type { Quads } from '../quads'
import { addAntennas, addDeck, addGallery } from './decks'
import { addFrame } from './frame'
import { addMast } from './mast'
import { BLUE, WARM } from './paints'
import { placeBeside } from './shape'

const GROUND = { y: GROUND_Y, yaw: -SKYTREE.angle + 0.16, roof: '#b7bfc0', haze: 0.9 }

/** 足元の商業施設と、となりに建つガラスのオフィスビル */
const addNeighbors = ({ addBox }: Quads) => {
  const mall = { width: 300, depth: 60, height: 30, wall: '#d5dadb', facade: 'offices' } as const
  const office = { width: 58, depth: 42, height: 158, wall: '#a9bccb', facade: 'glass' } as const
  addBox({ ...GROUND, ...mall, ...placeBeside(-30, 20) })
  addBox({ ...GROUND, ...office, ...placeBeside(168, 30) })
}

/** 東京スカイツリー。足元の三角形が、上へ向かって円に変わる */
export const addSkytree = (quads: Quads) => {
  addNeighbors(quads)
  addFrame(quads)
  addDeck(quads)
  addAntennas(quads)
  addGallery(quads)
  addMast(quads)
}

/** 塔のまわりに、うっすらにじむ光 */
export const addSkytreeLights = ({ addLight }: Lights) => {
  const addGlow = (y: number, radius: number, level: number, color: string) => {
    const position = at(SKYTREE.distance - 40, SKYTREE.angle, GROUND_Y + y)
    addLight({ position, color, radius, level, isHazy: true })
  }
  addGlow(235, 130, 0.22, BLUE)
  addGlow(115, 130, 0.14, BLUE)
  addGlow(332, 46, 0.16, WARM)
  addGlow(446, 40, 0.16, WARM)
  addGlow(626, 34, 0.3, '#cfe0ff')
}
