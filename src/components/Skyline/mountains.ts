import {
  BufferGeometry,
  DataTexture,
  DataUtils,
  Float32BufferAttribute,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
  ShaderMaterial,
} from 'three'
import { at, degrees } from '../../polar'
import { noise } from '../../textures/core'
import { EYE_Y } from './constants'
import { SKY, SKY_UNIFORMS } from './skyColor'

/** 山が見える範囲。角度（度）と、見上げる角度 */
const VIEW = { from: -126, to: -14, bottom: -0.6, top: 2.6 } as const
/** 空の球のすぐ内側に置く */
const DISTANCE = 940
const SEGMENTS = 56

const SAMPLES = 2048
/** 峰の並び。角度（度）・高さ・すその広がり */
type Peak = readonly [number, number, number]
const LAYERS: readonly { base: number; rough: number; peaks: readonly Peak[] }[] = [
  // 遠い山なみ
  {
    base: 0.5,
    rough: 0.55,
    peaks: [
      [-103, 0.45, 8],
      [-88, 0.35, 6],
      [-54, 0.75, 7],
      [-43, 0.9, 8],
      [-33, 0.6, 7],
    ],
  },
  // 真ん中の山なみ
  {
    base: 0.32,
    rough: 0.62,
    peaks: [
      [-80, 0.62, 4.5],
      [-73, 0.78, 5],
      [-66, 0.7, 4],
      [-60, 0.5, 5],
      [-47, 0.35, 8],
    ],
  },
  // いちばん手前の低い山と、三角にとがった峰
  {
    base: 0.36,
    rough: 0.32,
    peaks: [
      [-88, 1, 2.4],
      [-93, 0.3, 5],
      [-76, 0.25, 6],
      [-57, 0.3, 6],
    ],
  },
]

/** とがった尾根と深い谷がまざる、山の輪郭のムラ */
const getRoughness = (u: number, seed: number) =>
  [19, 43, 97, 211, 467].reduce(
    (sum, period, index) =>
      sum + (1 - Math.abs(noise(u, 0, period, 1, seed + index) * 2 - 1)) * 0.58 ** (index + 1),
    0,
  )

/** 3 列の山なみの輪郭を、角度ごとの高さにして 1 枚に収める */
const createRidgeTexture = () => {
  const data = new Uint16Array(SAMPLES * 4)
  for (let index = 0; index < SAMPLES; index++) {
    const u = (index + 0.5) / SAMPLES
    const angle = VIEW.from + (VIEW.to - VIEW.from) * u
    // 両端は地平線へ下げる
    const edge = Math.min(1, Math.min(u, 1 - u) * 6)
    LAYERS.forEach(({ base, rough, peaks }, layer) => {
      const peak = peaks.reduce(
        (sum, [center, height, spread]) =>
          sum + height * Math.exp(-(Math.abs((angle - center) / spread) ** 1.4)),
        0,
      )
      const shape = base + peak + (getRoughness(u, 111 + layer * 10) - 0.62) * rough * 2
      data[index * 4 + layer] = DataUtils.toHalfFloat(shape * edge)
    })
  }
  const texture = new DataTexture(data, SAMPLES, 1, RGBAFormat, HalfFloatType)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const VERTEX = /* glsl */ `
attribute vec2 spot;
varying vec2 vSpot;
varying vec3 vDirection;
void main() {
  vSpot = spot;
  vDirection = position - vec3(0.0, ${EYE_Y.toFixed(1)}, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FRAGMENT = /* glsl */ `
${SKY}
uniform sampler2D ridges;
uniform vec3 distant;
uniform vec3 nearby;
varying vec2 vSpot;
varying vec3 vDirection;

/** 奥から順に重ねる。色には濃さを掛けて持つ */
vec4 cover(vec4 under, vec3 color, float alpha) {
  return vec4(mix(under.rgb, color, alpha), alpha + under.a * (1.0 - alpha));
}

void main() {
  vec3 direction = normalize(vDirection);
  vec3 air = getSky(vec3(direction.x, max(direction.y, 0.0), direction.z));

  vec3 heights = texture2D(ridges, vec2((vSpot.x - ${VIEW.from.toFixed(1)}) / ${(VIEW.to - VIEW.from).toFixed(1)}, 0.5)).rgb;
  vec4 result = vec4(0.0);
  float blur = max(fwidth(vSpot.y), 0.001) * 0.8;
  for (int i = 0; i < 3; i++) {
    float order = float(i) * 0.5;
    float height = i == 0 ? heights.r : i == 1 ? heights.g : heights.b;
    float foot = 1.0 - clamp(vSpot.y / max(height, 0.01), 0.0, 1.0);
    float mist = mix(mix(0.7, 0.44, order), 0.95, foot * foot);
    vec3 color = mix(mix(distant, nearby, order), air, mist);
    result = cover(result, color, smoothstep(-blur, blur, height - vSpot.y));
  }
  gl_FragColor = vec4(result.rgb / max(result.a, 0.001), result.a);
  #include <colorspace_fragment>
}
`

const createGeometry = () => {
  const positions: number[] = []
  const spots: number[] = []
  const indices: number[] = []
  for (let index = 0; index <= SEGMENTS; index++) {
    const angle = VIEW.from + ((VIEW.to - VIEW.from) * index) / SEGMENTS
    for (const elevation of [VIEW.bottom, VIEW.top]) {
      const y = EYE_Y + Math.tan(degrees(elevation)) * DISTANCE
      positions.push(...at(DISTANCE, degrees(angle), y))
      spots.push(angle, elevation)
    }
    const start = index * 2
    if (index < SEGMENTS) indices.push(start, start + 2, start + 3, start, start + 3, start + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('spot', new Float32BufferAttribute(spots, 2))
  geometry.setIndex(indices)
  return geometry
}

/** 執務室の窓の先に見える、西の山なみ。空の上に重ねる 1 枚の帯に描く */
export const createMountains = () => {
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      ...SKY_UNIFORMS,
      ridges: { value: createRidgeTexture() },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  return { geometry: createGeometry(), material }
}
