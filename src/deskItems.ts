import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { ACCENTS, COLORS } from './constants'
import type { Contact, Part } from './geometry'

/** 机の上に置く小物。原点は天板の真ん中で、+z が座る人の側 */

const box = (width: number, height: number, depth: number) => new BoxGeometry(width, height, depth)

export const MUG: Part[] = [
  {
    geometry: new CylinderGeometry(0.038, 0.034, 0.09, 20),
    color: '#e8e2d5',
    position: [-0.42, 0.045, 0.02],
  },
  {
    geometry: new CylinderGeometry(0.032, 0.032, 0.002, 20),
    color: '#4a3021',
    position: [-0.42, 0.0905, 0.02],
  },
]
export const NOTEBOOK: Part[] = [
  {
    geometry: box(0.16, 0.014, 0.22),
    color: ACCENTS.rust,
    position: [-0.42, 0.007, 0.1],
    rotation: [0, 0.18, 0],
  },
  {
    geometry: new CylinderGeometry(0.004, 0.004, 0.14, 8),
    color: COLORS.frame,
    position: [-0.4, 0.018, 0.1],
    rotation: [Math.PI / 2, 0, 0.3],
  },
]
export const PAPERS: Part[] = [
  { geometry: box(0.21, 0.02, 0.297), color: '#f3f1ea', position: [0.52, 0.01, 0.04] },
  {
    geometry: box(0.21, 0.006, 0.297),
    color: '#fbfaf6',
    position: [0.52, 0.023, 0.04],
    rotation: [0, -0.12, 0],
  },
]
export const BOOKS: Part[] = [
  { geometry: box(0.17, 0.03, 0.23), color: ACCENTS.teal, position: [0.52, 0.015, -0.12] },
  {
    geometry: box(0.16, 0.024, 0.21),
    color: '#d5cfc2',
    position: [0.52, 0.042, -0.12],
    rotation: [0, 0.2, 0],
  },
]
export const SUCCULENT: Part[] = [
  {
    geometry: new CylinderGeometry(0.045, 0.036, 0.07, 18),
    color: '#e9e3d8',
    position: [-0.5, 0.035, -0.18],
  },
  ...[0, 1, 2, 3, 4, 5].map((index): Part => {
    const angle = (index * Math.PI) / 3
    return {
      geometry: new SphereGeometry(1, 8, 6).scale(0.016, 0.045, 0.016),
      color: index % 2 ? '#6d9762' : '#4d7a4c',
      position: [-0.5 + Math.sin(angle) * 0.022, 0.1, -0.18 + Math.cos(angle) * 0.022],
      rotation: [Math.cos(angle) * 0.5, 0, -Math.sin(angle) * 0.5],
    }
  }),
]

/** 天板に触れている部品の大きさから、下の陰を決める */
export const toContacts = (parts: Part[]): Contact[] =>
  parts.flatMap(({ geometry, position: [x, y, z] = [0, 0, 0], rotation = [0, 0, 0] }) => {
    geometry.computeBoundingBox()
    const box = geometry.boundingBox
    if (!box || y + box.min.y > 0.004) return []
    const size = [box.max.x - box.min.x, box.max.z - box.min.z] as const
    const isRound = geometry.type === 'CylinderGeometry'
    return [{ center: [x, z], size, yaw: rotation[1], isRound }]
  })
