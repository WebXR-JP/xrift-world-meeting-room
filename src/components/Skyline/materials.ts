import { AdditiveBlending, BackSide, ShaderMaterial, type Texture } from 'three'
import { createTexture, noise } from '../../textures/core'
import { EYE_Y, GROUND_Y, HORIZON } from './constants'
import { LAMP_SCALE } from './facades'
import { PACKING } from './quads'
import { SKY, SKY_UNIFORMS } from './skyColor'

/** 雲の濃さのムラ。粗いムラに細かいムラを重ねる */
const cloudNoise = (u: number, v: number) =>
  [4, 8, 16, 32, 64].reduce(
    (sum, period, index) => sum + noise(u, v, period, period, 90 + index) * 0.5 ** (index + 1),
    0,
  )

const SKY_VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const SKY_FRAGMENT = /* glsl */ `
${SKY}
uniform sampler2D clouds;
uniform vec3 cloudLit;
uniform vec3 cloudShade;
uniform vec3 moon;
varying vec3 vDirection;
float getCloud(vec2 spot) {
  float shape = texture2D(clouds, spot).g * 0.68 + texture2D(clouds, spot * 3.7 + 0.31).g * 0.32;
  return smoothstep(0.5, 0.72, shape);
}
void main() {
  vec3 direction = normalize(vDirection);
  vec3 color = getSky(direction);
  float up = direction.y;
  if (night > 0.0) {
    vec3 toMoon = direction - moon;
    float away = length(toMoon);
    float disc = smoothstep(0.0125, 0.0117, away);
    // 月の海のまだら模様
    float mare = texture2D(clouds, toMoon.xy * 12.0 + 0.4).g;
    vec3 face = vec3(1.0, 0.95, 0.84) * mix(0.62, 1.0, smoothstep(0.35, 0.6, mare));
    vec3 aura = vec3(0.42, 0.45, 0.58) * (exp(-away * 34.0) * 0.42 + exp(-away * 7.0) * 0.07);
    color += (disc * face + aura) * night;
  }
  if (up > 0.0) {
    // 平らな雲の層を下から見上げる形。地平線に近いほど、細く重なって見える
    vec2 spot = direction.xz / (up + 0.09) * 0.085 + vec2(0.13, 0.42);
    float cloud = getCloud(spot);
    // 太陽の側が明るく、反対側が陰になる
    float shade = getCloud(spot + sun.xz * 0.012);
    vec3 lit = mix(cloudLit, cloudShade, shade * 0.55);
    color = mix(color, lit, cloud * mix(0.86, 0.6, night) * smoothstep(0.015, 0.13, up));
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

/** 部屋の中と違って明るさの補正を掛けず、決めた色のまま出す */
export const createSkyMaterial = () =>
  new ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: { ...SKY_UNIFORMS, clouds: { value: createTexture(cloudNoise, false) } },
    side: BackSide,
    depthWrite: false,
    toneMapped: false,
  })

/** 部屋の端から反対の窓までより遠い所。ここまでは、部屋の物と同じ奥行きで描く */
const ROOM_REACH = 50
/** 地平線の奥行き。カメラに写るのは 1km までで、空と山なみはこれより奥にある */
const PLACED_HORIZON = 930

/**
 * 奥行きの目盛りは、遠いほど粗い。そのまま描くと、遠くの建物どうしの前後が決まらずにちらつく。
 * 画面の上の位置は変えずに、奥行きだけを地平線まで均等に配り直す
 */
export const PROJECT = /* glsl */ `
const vec3 EYE = vec3(0.0, ${EYE_Y.toFixed(1)}, 0.0);
/** カメラから見た 1m の長さ。VR では、カメラの大きさが身長に合わせて変わる */
float getMeter() {
  return length(modelViewMatrix[0].xyz);
}
vec4 project(vec4 view) {
  vec4 clip = projectionMatrix * view;
  float meter = getMeter();
  float distance = clip.w / meter;
  if (distance > ${ROOM_REACH.toFixed(1)}) {
    float ratio = min(log(distance / ${ROOM_REACH.toFixed(1)}) / ${Math.log(HORIZON / ROOM_REACH).toFixed(4)}, 1.0);
    float nearness = mix(${(1 / ROOM_REACH).toFixed(8)}, ${(1 / PLACED_HORIZON).toFixed(8)}, ratio) / meter;
    clip.z = (projectionMatrix[3][2] * nearness - projectionMatrix[2][2]) * clip.w;
  }
  return clip;
}
`

/** かすんで見えなくなっていく距離 */
export const HAZE_REACH = 4400

const CITY_VERTEX = /* glsl */ `
${PROJECT}
attribute vec4 tint;
attribute vec4 lamp;
attribute vec2 room;
varying vec2 vUv;
varying vec4 vTint;
varying vec4 vLamp;
varying vec2 vRoom;
varying vec3 vOffset;
varying vec3 vNormal;
varying float vHeight;
void main() {
  vUv = uv * ${PACKING.uv.toFixed(1)};
  vTint = vec4(tint.rgb * tint.rgb, tint.a);
  vLamp = lamp;
  vRoom = room * ${PACKING.room.toFixed(1)};
  vNormal = normal;
  vHeight = position.y - ${GROUND_Y.toFixed(1)};
  vOffset = position - EYE;
  gl_Position = project(modelViewMatrix * vec4(position, 1.0));
}
`

const CITY_FRAGMENT = /* glsl */ `
${SKY}
uniform vec3 skylight;
uniform vec3 sunlight;
uniform vec3 mirroredCity;
uniform sampler2D map;
uniform sampler2D lamps;
// 小さい型で持つ図は、描くときに色を戻す
#ifdef IS_PACKED
  #define UNPACK(color) (pow(color, vec3(2.2)))
#else
  #define UNPACK(color) (color)
#endif
varying vec2 vUv;
varying vec4 vTint;
varying vec4 vLamp;
varying vec2 vRoom;
varying vec3 vOffset;
varying vec3 vNormal;
varying float vHeight;
void main() {
  vec4 texel = texture2D(map, vUv);
  vec3 normal = normalize(vNormal);
  vec3 direction = normalize(vOffset);
  float isWall = 1.0 - step(0.6, normal.y);
  vec3 light = skylight * (0.85 + 0.15 * normal.y) + sunlight * max(dot(normal, sun), 0.0);
  // 壁は、道に近いほど暗い
  light *= mix(1.0, mix(0.62, 1.0, smoothstep(0.0, 30.0, vHeight)), isWall);
  // 夜は逆に、街灯の明かりが足元の壁に届く
  light += vec3(0.34, 0.2, 0.09) * night * isWall * exp(-vHeight / 11.0);
  vec3 color = vTint.rgb * UNPACK(texel.rgb) * light;
  // 窓に空を映す。見下ろす窓には街が映るので暗い
  float shine = isWall * step(vUv.x, 0.75) * texel.a;
  vec3 mirrored = reflect(direction, normal);
  vec3 reflection = mix(mirroredCity, getSky(mirrored), smoothstep(-0.22, 0.05, mirrored.y));
  color = mix(color, reflection, shine * 0.62);
  // 遠いほど空の色に溶かす
  float haze = (1.0 - exp(-length(vOffset) / ${HAZE_REACH.toFixed(1)})) * vTint.a;
  color = mix(color, getSky(vec3(direction.x, max(direction.y, 0.0), direction.z)), haze);
  if (night > 0.0) {
    // 窓は部屋ごとに、点いている所と消えている所がある。ほかは面ごと光る
    vec3 rooms = UNPACK(texture2D(lamps, vRoom).rgb) * texel.a * ${LAMP_SCALE.toFixed(1)};
    color += vLamp.rgb * mix(vec3(1.0), rooms, vLamp.a) * night * (1.0 - haze * 0.6);
  }
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

/** 街と地面の素材。日の当たり方・窓の映り込み・遠くのかすみと、夜の明かりを付ける */
export const createCityMaterial = (map: Texture, lamps: Texture, isPacked = false) =>
  new ShaderMaterial({
    defines: isPacked ? { IS_PACKED: '' } : {},
    vertexShader: CITY_VERTEX,
    fragmentShader: CITY_FRAGMENT,
    uniforms: { ...SKY_UNIFORMS, map: { value: map }, lamps: { value: lamps } },
    toneMapped: false,
  })

/** 明かりの見かけの大きさの下限。小さすぎると、頭を動かしたときにちらつく */
export const LAMP_SIZE_LIMIT = 0.0021

/** 遠くの明かりが空気のゆらぎでまたたくときの、いちばん暗いときと、きらっと光ったときの明るさ */
const TWINKLE = { low: 0.3, high: 3.2 } as const

const LIGHT_VERTEX = /* glsl */ `
${PROJECT}
uniform float night;
uniform float time;
attribute vec3 spot;
attribute vec3 shade;
attribute vec2 kind;
varying vec2 vCorner;
varying vec3 vShade;
varying float vCore;
/** 遠い明かりほど大きく、1 つずつ違う速さでまたたく */
float getTwinkle(float distance) {
  float seed = fract(float(gl_InstanceID) * 0.618034);
  float speed = 3.2 + seed * 3.6;
  float start = seed * 97.0;
  float wave = sin(time * speed + start) * 0.5 + sin(time * speed * 1.73 + start * 1.9) * 0.3 + sin(time * speed * 2.61 + start * 3.1) * 0.2;
  float glint = pow(0.5 + 0.5 * wave, 2.6);
  return mix(1.0, mix(${TWINKLE.low.toFixed(1)}, ${TWINKLE.high.toFixed(1)}, glint), smoothstep(500.0, 1500.0, distance));
}
void main() {
  vec3 offset = spot - EYE;
  float distance = length(offset);
  vec4 center = modelViewMatrix * vec4(spot, 1.0);
  // 見かけの大きさに下限を付け、その分だけ暗くする
  float radius = max(kind.x, distance * ${LAMP_SIZE_LIMIT});
  center.xy += position.xy * radius * getMeter();
  gl_Position = project(center);
  vCorner = position.xy;
  vCore = step(-1.5, kind.y);
  // 街の明かりだけがまたたく。にじんだ光と、空の星は揺らさない
  float steady = vCore > 0.5 && offset.y < 0.0 ? getTwinkle(distance) : 1.0;
  float blink = kind.y < 0.0 ? steady : 0.18 + 0.82 * smoothstep(-0.3, 0.7, sin(time * 2.0 + kind.y));
  vShade = shade * blink * night * pow(kind.x / radius, 0.8);
}
`

const LIGHT_FRAGMENT = /* glsl */ `
varying vec2 vCorner;
varying vec3 vShade;
varying float vCore;
void main() {
  float away = length(vCorner);
  float halo = pow(max(1.0 - away, 0.0), 2.6);
  gl_FragColor = vec4(vShade * (halo * 0.6 + vCore * smoothstep(0.42, 0.0, away)), 1.0);
  #include <colorspace_fragment>
}
`

/** 街灯や店の明かりなど、小さな明かりの素材。まわりに光がにじむ */
export const createLightMaterial = () =>
  new ShaderMaterial({
    vertexShader: LIGHT_VERTEX,
    fragmentShader: LIGHT_FRAGMENT,
    uniforms: { night: SKY_UNIFORMS.night, time: { value: 0 } },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
