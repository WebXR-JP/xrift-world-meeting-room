import { Vector3 } from 'three'
import { at, degrees } from '../../polar'

/** 窓の外を見る目の高さ */
export const EYE_Y = 1.6
/** 高層階から見下ろす、地面の高さ */
export const GROUND_Y = -150
/** 1 軒ずつ建てる街の広さ。ここから先は、かすんだ遠景にする */
export const CITY_RADIUS = 900
/** 地面が空に溶ける所 */
export const HORIZON = 12000

/** 太陽の角度と高さ。ラウンジから見る街に日が当たり、執務室からは逆光になる */
const SUN = { angle: degrees(-54), elevation: degrees(36) } as const
export const SUN_DIRECTION = new Vector3(
  ...at(Math.cos(SUN.elevation), SUN.angle, Math.sin(SUN.elevation)),
)

/** 月の角度と高さ。ラウンジのソファから、海の上に見える */
export const MOON = { angle: degrees(199), elevation: degrees(15) } as const
export const MOON_DIRECTION = new Vector3(
  ...at(Math.cos(MOON.elevation), MOON.angle, Math.sin(MOON.elevation)),
)

/** 東京タワー。高さは本物と同じ 333m。ラウンジの正面と、客席の左の窓から見える */
export const TOKYO_TOWER = {
  angle: degrees(166),
  distance: 800,
  height: 333,
  parkRadius: 95,
} as const

/** 東京スカイツリー。高さは本物と同じ 634m。発表ステージの窓の正面に見える */
export const SKYTREE = { angle: degrees(108), distance: 2600, height: 634 } as const

/** 海が見える向き。ラウンジの右手 */
export const BAY = { from: degrees(180), to: degrees(236), distance: 1500 } as const

/** 遠くの橋 */
export const BRIDGE = { angle: degrees(203), distance: 2700 } as const
