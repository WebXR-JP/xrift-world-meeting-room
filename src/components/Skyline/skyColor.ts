import { Color } from 'three'
import { MOON_DIRECTION, SUN_DIRECTION } from './constants'

/**
 * 空の色。遠くの建物も同じ計算の色に溶かすので、地平線で空とつながる
 */
export const SKY = /* glsl */ `
uniform vec3 sun;
uniform vec3 zenith;
uniform vec3 middle;
uniform vec3 horizon;
uniform vec3 sunside;
uniform float night;
vec3 getSky(vec3 direction) {
  float up = max(direction.y, 0.0);
  vec2 flatSun = normalize(sun.xz);
  float toSun = max(dot(normalize(direction.xz + 0.0001), flatSun), 0.0);
  vec3 low = mix(horizon, sunside, toSun * toSun * 0.8);
  vec3 color = mix(low, middle, smoothstep(0.0, 0.2, up));
  color = mix(color, zenith, smoothstep(0.12, 0.75, up));
  float glow = max(dot(direction, sun), 0.0) * (1.0 - night);
  return color + sunside * (pow(glow, 10.0) * 0.18 + pow(glow, 120.0) * 0.35);
}
`

/** 昼の色と夜の色。夜の地平線は、街の明かりでほのかに明るい */
const COLORS = {
  zenith: [new Color('#2f79c4'), new Color('#060c1f')],
  middle: [new Color('#86bbe6'), new Color('#101b3b')],
  horizon: [new Color('#dce9f0'), new Color('#363a5c')],
  sunside: [new Color('#fff0d6'), new Color('#4d4258')],
  cloudLit: [new Color(1, 0.985, 0.96), new Color('#2b3352')],
  cloudShade: [new Color(0.7, 0.77, 0.86), new Color('#141b35')],
  /** 建物に当たる、空からの光と、日の光（夜は月明かり） */
  skylight: [new Color(0.5, 0.58, 0.7), new Color(0.025, 0.032, 0.062)],
  sunlight: [new Color(1.02, 0.898, 0.714), new Color(0.02, 0.026, 0.045)],
  /** 見下ろす窓に映る街 */
  mirroredCity: [new Color(0.16, 0.19, 0.23), new Color(0.012, 0.015, 0.028)],
  /** 奥の山と、手前の山 */
  distant: [new Color('#5d80ab'), new Color('#1c2340')],
  nearby: [new Color('#3d5c84'), new Color('#10162c')],
} as const

type ColorName = keyof typeof COLORS
const NAMES = Object.keys(COLORS) as ColorName[]

/** 空・街・山の素材で共有する。値を変えると、全部がいっしょに変わる */
export const SKY_UNIFORMS = {
  sun: { value: SUN_DIRECTION },
  moon: { value: MOON_DIRECTION },
  night: { value: 0 },
  ...(Object.fromEntries(NAMES.map((name) => [name, { value: COLORS[name][0].clone() }])) as Record<
    ColorName,
    { value: Color }
  >),
}

/** 夜の深さ（0 で昼、1 で夜）に合わせて、空と街の色を変える */
export const setSkyNight = (night: number) => {
  SKY_UNIFORMS.night.value = night
  for (const name of NAMES) SKY_UNIFORMS[name].value.lerpColors(...COLORS[name], night)
}
