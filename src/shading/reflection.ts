import { OPENINGS } from '../constants'
import { FLOORPLAN, toFloat } from './glsl'

/**
 * 磨いた石の床の映り込み。鏡のように部屋をもう一度描くと重いので、映る先の壁・窓・天井を計算で求める。
 * フロアが円いので、見返した向きの直線と円の交点だけで、何が映るかが決まる。家具や人は映らない
 */
export const REFLECTION = /* glsl */ `
${FLOORPLAN}
uniform vec3 horizon;
uniform vec3 middle;
uniform vec3 sunside;

/** 半径 size の円に、内側から当たるまでの長さ */
float getExit(float a, float b, float c, float size) {
  return (-b + sqrt(max(0.0, b * b - a * (c - size * size)))) / a;
}

/** 遠くの物ほど、石の細かいでこぼこでぼける */
float getBlur(float reach) {
  return 0.02 + reach * 0.04;
}

/** 受付の出口の中なら 1 */
float getOpeningLook(float angle, float height, float blur) {
  return smoothstep(OPENING + blur * 0.1, OPENING - blur * 0.1, getOpeningGap(angle))
    * smoothstep(${toFloat(OPENINGS.height)} + blur, ${toFloat(OPENINGS.height)} - blur, height);
}

/** 天井。照明の輪と線が、光の筋になって映る */
vec3 getCeilingLook(vec2 spot, float blur) {
  float radius = length(spot);
  float angle = getAngle(spot);
  vec3 plain = mix(vec3(0.5, 0.49, 0.47), vec3(0.09, 0.08, 0.07), night);
  float ring = near(radius - CORRIDOR, 0.05 + blur) * 0.05 / (0.05 + blur);
  float isRoom = step(FRONT + 0.9, radius) * step(getOpenArea(angle), 0.5);
  float line = near(getLineGap(radius, angle), 0.05 + blur) * 0.05 / (0.05 + blur) * isRoom;
  return plain + vec3(2.6, 2.4, 2.1) * mix(1.0, 0.45, night) * (ring + line);
}

/** 窓。上へ見返すので、いつも空が映る */
vec3 getWindowLook(float height, float angle, float up, float blur) {
  vec3 sky = mix(horizon, middle, smoothstep(0.0, 0.35, up)) + sunside * 0.12 * night;
  float bar = abs(fract(angle / 0.0872665 + 0.5) - 0.5) * 0.0872665 * GLAZING;
  sky *= mix(1.0, smoothstep(0.02, 0.09 + blur, bar), 0.8);
  float open = smoothstep(0.36 - blur, 0.36 + blur, height) * smoothstep(3.66 + blur, 3.66 - blur, height);
  vec3 sill = mix(vec3(0.42), vec3(0.1, 0.09, 0.08), night);
  return mix(sill, sky, open);
}

/** 受付の中。照明の入った棚と、暗い天井 */
vec3 getShelfLook(vec3 spot, vec3 direction, float reach, float blur, vec3 dim) {
  float height = direction.y * reach;
  float angle = getAngle(spot.xz + direction.xz * reach);
  float row = fract(height / 0.43 - 0.23);
  float glow = 0.35 + 0.65 * smoothstep(0.0, 0.9, row);
  vec3 shelf = vec3(0.62, 0.4, 0.22) * mix(glow, 0.6, clamp(blur * 3.0, 0.0, 1.0));
  vec3 look = mix(shelf * mix(1.0, 0.8, night), dim, getOpeningLook(angle, height, blur));
  return mix(look, vec3(0.06, 0.045, 0.03), smoothstep(HEIGHT - blur, HEIGHT + blur, height));
}

/** 受付を囲む壁の、廊下の側。下は木、上は黒 */
vec3 getCoreLook(vec3 spot, vec3 direction, float reach, float blur, vec3 dim) {
  float height = direction.y * reach;
  float angle = getAngle(spot.xz + direction.xz * reach);
  vec3 wood = mix(vec3(0.4, 0.27, 0.15), vec3(0.17, 0.1, 0.05), night);
  vec3 look = mix(wood, vec3(0.035), smoothstep(1.0 - blur, 1.0 + blur, height));
  return mix(look, dim, getOpeningLook(angle, height, blur));
}

vec3 getReflection(vec3 spot, vec3 direction) {
  float a = max(dot(direction.xz, direction.xz), 1e-4);
  float b = dot(spot.xz, direction.xz);
  float c = dot(spot.xz, spot.xz);
  float radius = sqrt(c);
  float top = HEIGHT / max(direction.y, 1e-3);
  vec3 dim = mix(vec3(0.36, 0.35, 0.33), vec3(0.12, 0.1, 0.08), night);
  // 出口の厚みの中では、受付と廊下の映り込みをなじませる
  float isInside = 1.0 - smoothstep(SHELF, CORE, radius);
  vec3 look = vec3(0.0);
  if (isInside > 0.0) {
    float reach = getExit(a, b, c, SHELF);
    look += isInside * getShelfLook(spot, direction, reach, getBlur(min(reach, top)), dim);
  }
  if (isInside < 1.0) {
    float reach = getExit(a, b, c, GLAZING);
    float blur = getBlur(min(reach, top));
    float height = direction.y * reach;
    float angle = getAngle(spot.xz + direction.xz * reach);
    vec3 outside = getWindowLook(height, angle, direction.y, blur);
    // 廊下からは、部屋のガラスと部屋の中を通して見るので、窓が弱く映る
    if (radius < FRONT) outside *= 0.72;
    // ラウンジとボックス席からは、となりの部屋の窓ではなく、間の木の壁が見える
    if (radius > FRONT && getOpenArea(angle) != getOpenArea(getAngle(spot.xz))) {
      outside = mix(vec3(0.42, 0.28, 0.15), vec3(0.16, 0.1, 0.05), night);
    }
    // 円い壁の端が、床に縦の線になって出ないよう、ぼかしてつなぐ
    float core = b * b - a * (c - CORE * CORE);
    float isCore = b < 0.0 ? smoothstep(-2.5, 4.0, core / a) : 0.0;
    if (isCore > 0.0) {
      float wall = max(0.0, (-b - sqrt(max(0.0, core))) / a);
      outside = mix(outside, getCoreLook(spot, direction, wall, getBlur(min(wall, top)), dim), isCore);
      height = mix(height, direction.y * wall, isCore);
    }
    vec3 ceiling = getCeilingLook(spot.xz + direction.xz * top, blur);
    look += (1.0 - isInside) * mix(outside, ceiling, smoothstep(HEIGHT - blur, HEIGHT + blur, height));
  }
  return look;
}
`
