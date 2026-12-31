import { Color, MathUtils, type MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { MATERIALS } from '../../materials'

/** 昼の値と夜の値 */
type Pair<T> = readonly [T, T]

/** 夜は、窓の外が映えるように部屋の照明を落とす。人の顔が見える明るさは残す */
export const LIGHTS = {
  hemisphere: {
    intensity: [2.3, 1.35],
    color: ['#fffdf8', '#ffeedb'],
    groundColor: ['#857b6e', '#554d46'],
  },
  directional: { intensity: [1.35, 0.8], color: ['#fff4e4', '#ffd9ac'] },
} as const satisfies Record<string, Record<string, Pair<number> | Pair<string>>>

const toColors = ([day, night]: Pair<string>): Pair<Color> => [new Color(day), new Color(night)]

export const LIGHT_COLORS = {
  hemisphere: toColors(LIGHTS.hemisphere.color),
  ground: toColors(LIGHTS.hemisphere.groundColor),
  directional: toColors(LIGHTS.directional.color),
}

/** 光の計算をしない素材は、色を掛けて暗くする */
const UNLIT = (
  [
    [MATERIALS.windowGlass, '#5c6880'],
    [MATERIALS.frontGlass, '#a09a92'],
    [MATERIALS.film, '#a8a198'],
    [MATERIALS.mirroredFloor, '#4c4944'],
    [MATERIALS.mirroredView, '#4a4550'],
    [MATERIALS.lampShade, '#ffc987'],
    [MATERIALS.wash, '#ffffff'],
  ] satisfies [MeshBasicMaterial, string][]
).map(([material, night]) => ({
  material,
  colors: [material.color.clone(), new Color(night)] as Pair<Color>,
}))

/** 映り込みには昼の窓が入っているので、夜は弱める。よく映る金属ほど弱くする */
const REFLECTIVE = Object.values(MATERIALS)
  .filter((material) => material instanceof MeshStandardMaterial)
  .filter(({ envMap }) => envMap !== null)
  .map((material) => ({
    material,
    day: material.envMapIntensity,
    night: material.envMapIntensity * (material.metalness > 0.5 ? 0.24 : 0.42),
  }))
/** ランプの下の明るさ */
const LAMP_POOL = 0.3

/** 夜の深さ（0 で昼、1 で夜）に合わせて、部屋の素材の見え方を変える */
export const setMaterialsNight = (night: number) => {
  for (const { material, colors } of UNLIT) material.color.lerpColors(...colors, night)
  for (const { material, day, night: dark } of REFLECTIVE) {
    material.envMapIntensity = MathUtils.lerp(day, dark, night)
  }
  MATERIALS.lampPool.opacity = LAMP_POOL * night
  MATERIALS.lampPool.visible = night > 0
}
