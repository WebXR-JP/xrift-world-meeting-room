import { AdditiveBlending, type DataTexture, ShaderMaterial } from 'three'
import { HAZE_REACH, LAMP_SIZE_LIMIT, PROJECT } from '../materials'
import { SKY, SKY_UNIFORMS } from '../skyColor'
import { ROAD_WIDTH } from './cars'

/** 街の動きの時刻（秒） */
export const TRAFFIC_TIME = { value: 0 }

/** 時刻から、車の位置と向きを決める */
const DRIVE = /* glsl */ `
uniform highp sampler2D roads;
uniform float time;
/** 道筋の、図の上の始まり・点の数・点の間隔・輪なら 1 */
attribute vec4 road;
/** 道の真ん中から左へのずれ・速さ・はじめの位置 */
attribute vec3 drive;
attribute vec3 size;
attribute vec4 tint;

vec3 getRoadPoint(float index) {
  float spot = road.w > 0.5 ? mod(index, road.y) : clamp(index, 0.0, road.y - 1.0);
  int texel = int(road.x + spot + 0.5);
  return texelFetch(roads, ivec2(texel % ${ROAD_WIDTH}, texel / ${ROAD_WIDTH}), 0).xyz;
}

/** heading は進む向き（x・z）、visible は道の端で消えるための大きさ */
void getCar(out vec3 center, out vec2 heading, out float visible) {
  float length = road.z * (road.y - 1.0 + road.w);
  float along = mod(drive.z + drive.y * time, length);
  float index = floor(along / road.z);
  float ratio = along / road.z - index;
  vec3 before = getRoadPoint(index - 1.0);
  vec3 from = getRoadPoint(index);
  vec3 to = getRoadPoint(index + 1.0);
  vec3 after = getRoadPoint(index + 2.0);
  heading = normalize(mix(to.xz - before.xz, after.xz - from.xz, ratio));
  center = mix(from, to, ratio) + vec3(heading.y, 0.0, -heading.x) * drive.x;
  float edge = min(along, length - along);
  visible = max(road.w, smoothstep(0.0, 14.0, edge));
}
`

const BODY_VERTEX = /* glsl */ `
${PROJECT}
${DRIVE}
varying vec3 vSpot;
varying vec4 vTint;
varying vec3 vOffset;
varying vec3 vNormal;
void main() {
  vec3 center;
  vec2 heading;
  float visible;
  getCar(center, heading, visible);
  // x が進む向きの左、z が前
  mat3 turn = mat3(heading.y, 0.0, -heading.x, 0.0, 1.0, 0.0, heading.x, 0.0, heading.y);
  vSpot = position;
  vTint = tint;
  vNormal = turn * normal;
  vec3 place = center + turn * (position * size * visible);
  vOffset = place - EYE;
  gl_Position = project(modelViewMatrix * vec4(place, 1.0));
}
`

const BODY_FRAGMENT = /* glsl */ `
${SKY}
uniform vec3 skylight;
uniform vec3 sunlight;
varying vec3 vSpot;
varying vec4 vTint;
varying vec3 vOffset;
varying vec3 vNormal;
void main() {
  // 窓。上から見ると前と後ろに黒い帯、横から見ると上の半分が黒い
  float isTop = step(0.9, vNormal.y);
  float isCar = 1.0 - step(0.5, vTint.a);
  float front = step(0.1, vSpot.z) * step(vSpot.z, 0.23);
  float back = step(-0.4, vSpot.z) * step(vSpot.z, -0.31);
  float side = step(0.55, vSpot.y) * step(-0.4, vSpot.z) * step(vSpot.z, 0.23);
  float glass = mix(mix(step(0.55, vSpot.y) * step(0.36, vSpot.z), side, isCar), max(front, back) * isCar, isTop);
  vec3 color = mix(vTint.rgb, vec3(0.02, 0.025, 0.03), glass * 0.9);
  color *= skylight * (0.85 + 0.15 * vNormal.y) + sunlight * max(dot(vNormal, sun), 0.0);
  // 街灯の明かりを受ける
  color += vTint.rgb * vec3(0.3, 0.18, 0.08) * night * (1.0 - glass);
  vec3 direction = normalize(vOffset);
  float haze = 1.0 - exp(-length(vOffset) / ${HAZE_REACH.toFixed(1)});
  color = mix(color, getSky(vec3(direction.x, max(direction.y, 0.0), direction.z)), haze);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

export const createCarMaterial = (roads: DataTexture) =>
  new ShaderMaterial({
    vertexShader: BODY_VERTEX,
    fragmentShader: BODY_FRAGMENT,
    uniforms: { ...SKY_UNIFORMS, roads: { value: roads }, time: TRAFFIC_TIME },
    toneMapped: false,
  })

const LAMP_VERTEX = /* glsl */ `
${PROJECT}
${DRIVE}
uniform float night;
varying vec2 vCorner;
varying vec3 vShade;
void main() {
  vec3 center;
  vec2 heading;
  float visible;
  getCar(center, heading, visible);
  // こちらへ来る車は白、向こうへ行く車は赤。曲がると色が移り変わる
  float coming = smoothstep(-0.3, 0.3, -dot(heading, normalize(center.xz)));
  center.xz += heading * size.z * (coming - 0.5);
  center.y += 0.9;
  vec4 spot = modelViewMatrix * vec4(center, 1.0);
  float radius = max(2.6, length(center - EYE) * ${LAMP_SIZE_LIMIT});
  spot.xy += position.xy * radius * getMeter();
  gl_Position = project(spot);
  vCorner = position.xy;
  vShade = mix(vec3(1.0, 0.024, 0.01), vec3(1.0, 0.92, 0.78), coming) * night * visible * pow(2.6 / radius, 0.8) * 0.85;
}
`

const LAMP_FRAGMENT = /* glsl */ `
varying vec2 vCorner;
varying vec3 vShade;
void main() {
  float away = length(vCorner);
  float halo = pow(max(1.0 - away, 0.0), 2.6);
  gl_FragColor = vec4(vShade * (halo * 0.6 + smoothstep(0.42, 0.0, away)), 1.0);
  #include <colorspace_fragment>
}
`

export const createCarLampMaterial = (roads: DataTexture) =>
  new ShaderMaterial({
    vertexShader: LAMP_VERTEX,
    fragmentShader: LAMP_FRAGMENT,
    uniforms: { night: SKY_UNIFORMS.night, roads: { value: roads }, time: TRAFFIC_TIME },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
