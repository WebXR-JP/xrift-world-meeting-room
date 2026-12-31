import { BoxGeometry, type BufferGeometry, PlaneGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLORS, SIGNALS } from '../../constants'
import { mergeParts } from '../../geometry'
import { createLettering } from '../../lettering'
import { ICONS } from './icons'

export const KEY_SIZE = 0.17
export const KEY_DEPTH = 0.012

export interface KeyLook {
  icon: keyof typeof ICONS
  label: string
  isOn: boolean
}

/** ボタンの面・図記号・名前を 1 つにまとめた形 */
const createFace = ({ icon, label, isOn }: KeyLook) =>
  mergeParts(
    [
      {
        geometry: new BoxGeometry(KEY_SIZE, KEY_SIZE, KEY_DEPTH),
        color: isOn ? COLORS.signText : '#2b2e33',
        position: [0, 0, KEY_DEPTH / 2],
      },
      {
        geometry: ICONS[icon],
        color: isOn ? COLORS.charcoal : COLORS.signText,
        position: [0, 0.018, KEY_DEPTH + 0.001],
        scale: [0.068, 0.068, 0.068],
      },
      {
        geometry: createLettering(label, 0.013, 'regular', 'center'),
        color: isOn ? COLORS.charcoal : '#a9adb3',
        position: [0, -0.06, KEY_DEPTH + 0.001],
      },
    ],
    { isPlain: true },
  )

const faces = new Map<string, BufferGeometry>()
export const getFace = (look: KeyLook) => {
  const key = `${look.icon}-${look.label}-${look.isOn}`
  const face = faces.get(key) ?? createFace(look)
  faces.set(key, face)
  return face
}

/** ボタンの下の細い光 */
const createLine = (color: string) =>
  mergeParts(
    [
      {
        geometry: new PlaneGeometry(KEY_SIZE, 0.006),
        color,
        position: [0, -KEY_SIZE / 2 - 0.013, 0.001],
      },
    ],
    { isPlain: true },
  )
export const LINES = { on: createLine(SIGNALS.free), off: createLine('#3a3d41') }

/** ボタンを並べる黒い台 */
export const createPlate = ([width, height, depth]: [number, number, number], radius: number) =>
  mergeParts(
    [{ geometry: new RoundedBoxGeometry(width, height, depth, 2, radius), color: '#16181a' }],
    { isPlain: true },
  )
