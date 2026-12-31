import { SUN_DIRECTION } from '../components/Skyline/constants'
import { SHADE_REACH } from '../arcs'
import { BOOTH, BOOTHS } from '../booths'
import { ROOM_MIDDLE, STAGE } from '../constants'
import { HALL } from '../hall'
import { at } from '../polar'
import { MEETING_ROOMS } from '../rooms'
import { FLOORPLAN, toFloat, toList } from './glsl'

/** ボックス席の、机の真ん中 */
const BOOTH_SPOTS = BOOTHS.map(({ from, to }) => {
  const [x, , z] = at((BOOTH.inner + BOOTH.outer) / 2, (from + to) / 2)
  return `vec2(${toList([x, z])})`
})

const FLAT = Math.hypot(SUN_DIRECTION.x, SUN_DIRECTION.z)

/**
 * フロア全体の明るさの図。赤が昼、緑が夜。1 で、ふつうの明るさの 2 倍を表す。
 * 光の計算を毎フレームする代わりに、窓からの光・照明の下の明るさ・壁ぎわの陰を、真上から見た 1 枚の絵にする。
 * 床には、家具の影の図（shadow の赤が部屋の明かり、緑が日の光）を掛ける
 */
export const LIGHT_MAP_FRAGMENT = /* glsl */ `
${FLOORPLAN}
uniform sampler2D shadow;
uniform bool isCeiling;
uniform vec2 texel;
varying vec2 vUv;

/** 壁ぎわほど暗くする */
float occlude(float away, float reach, float depth) {
  return 1.0 - depth * exp(-max(0.0, away) / reach);
}

float getEdges(float radius, float angle) {
  float walls = occlude(getWallGap(angle) * radius - 0.07, 0.42, 0.45);
  if (radius < CORE) return getOpeningGap(angle) < OPENING ? 1.0 : occlude(SHELF - radius, 0.2, 0.6);
  if (radius < FRONT) return getOpeningGap(angle) < OPENING ? 1.0 : occlude(radius - CORE, 0.4, 0.5);
  return walls * occlude(GLAZING - 0.42 - radius, 0.2, 0.45);
}

/** 窓から差し込む日の光。窓の桟が、床に長い影を落とす */
float getSunlight(vec2 spot) {
  vec2 toSun = vec2(${toFloat(SUN_DIRECTION.x / FLAT)}, ${toFloat(SUN_DIRECTION.z / FLAT)});
  float along = dot(spot, toSun);
  float away = -along + sqrt(max(0.0, along * along - dot(spot, spot) + GLAZING * GLAZING));
  float height = away * ${toFloat(SUN_DIRECTION.y / FLAT)};
  vec2 window = spot + toSun * away;
  float angle = getAngle(window);
  // 太陽の大きさの分だけ、離れるほど影のふちがぼける
  float blur = 0.02 + away * 0.012;
  float light = smoothstep(0.36 - blur, 0.36 + blur, height) * smoothstep(3.66 + blur, 3.66 - blur, height);
  float bar = abs(fract(angle / 0.0872665 + 0.5) - 0.5) * 0.0872665 * GLAZING;
  light *= smoothstep(0.03 - blur, 0.05 + blur, bar);
  // となりの部屋の窓からの光は、間の壁でさえぎられる
  float wall = getWallGap(angle) * GLAZING;
  light *= smoothstep(0.0, 0.25, wall) * step(FRONT, length(spot));
  // 窓に浅い角度で当たる光は、ほとんど入らない
  return light * smoothstep(0.12, 0.6, dot(normalize(window), toSun));
}

/** 会議の机の上の、細長い照明の下 */
float getTableLight(vec2 spot) {
  float light = 0.0;
${MEETING_ROOMS.map(({ from, to }) => {
  const angle = (from + to) / 2
  const [cos, sin] = [toFloat(Math.cos(angle)), toFloat(Math.sin(angle))]
  return `  {
    vec2 away = spot - vec2(${sin}, -(${cos})) * ${toFloat(ROOM_MIDDLE)};
    vec2 local = vec2(dot(away, vec2(${cos}, ${sin})), dot(away, vec2(-(${sin}), ${cos})));
    light += near(max(0.0, abs(local.x) - 1.9), 1.5) * near(local.y, 1.7);
  }`
}).join('\n')}
  return light;
}

/** ボックス席の机の上の、低いランプの下 */
float getBoothLight(vec2 spot) {
  vec2 tables[${BOOTH_SPOTS.length}] = vec2[${BOOTH_SPOTS.length}](${BOOTH_SPOTS.join(', ')});
  float light = 0.0;
  for (int i = 0; i < ${BOOTH_SPOTS.length}; i++) light += near(distance(spot, tables[i]), 1.35);
  return light;
}

/** 発表ステージの壇。天井のレールの照明が当たる */
float getStageLight(vec2 spot) {
  vec2 away = spot - vec2(${toFloat(HALL.origin[0])}, ${toFloat(HALL.origin[2])});
  vec2 local = vec2(
    away.x * ${toFloat(Math.cos(HALL.yaw))} - away.y * ${toFloat(Math.sin(HALL.yaw))},
    away.x * ${toFloat(Math.sin(HALL.yaw))} + away.y * ${toFloat(Math.cos(HALL.yaw))}
  );
  float isDeck = smoothstep(${toFloat(STAGE.depth + STAGE.stepDepth + 0.6)}, ${toFloat(STAGE.depth)}, local.y);
  return near(local.x + 0.4, 3.6) * near(local.y - 2.6, 2.6) * isDeck * step(FRONT, length(spot));
}

vec2 getFloor(vec2 spot, float radius, float angle) {
  vec2 light;
  if (radius < FRONT) {
    // 受付。棚の光が足元へ落ち、天井の小さな照明が丸く照らす
    float shelf = exp(-max(0.0, SHELF - radius) / 1.5);
    float lamp = near(getGap(angle, (floor(angle / 0.5235988) + 0.5) * 0.5235988) * 4.6, 0.75) * near(radius - 4.6, 0.75);
    vec2 inside = vec2(0.66, 0.42) + vec2(0.26, 0.42) * shelf + vec2(0.16, 0.34) * lamp;
    float ring = near(radius - CORRIDOR, 1.15);
    vec2 corridor = vec2(0.66, 0.36) + vec2(0.3, 0.5) * ring;
    // 出口のところで、受付と廊下の明るさをなじませる
    light = mix(inside, corridor, smoothstep(SHELF - 0.6, CORE + 0.8, radius));
  } else {
    float isOpen = step(0.5, getOpenArea(angle));
    float daylight = exp(-(GLAZING - radius) / 3.6);
    float line = near(getLineGap(radius, angle), 0.8) * (1.0 - isOpen) * smoothstep(FRONT, FRONT + 1.6, radius);
    light = vec2(0.6, 0.56) + vec2(0.18, 0.4) * line + vec2(0.5, 0.06) * daylight + vec2(0.1, 0.0) * isOpen;
    light += vec2(0.1, 0.6) * getTableLight(spot) + vec2(0.3, 0.9) * getStageLight(spot);
    light += vec2(0.14, 0.7) * getBoothLight(spot);
  }
  return light * getEdges(radius, angle);
}

vec2 getCeiling(vec2 spot, float radius, float angle) {
  if (radius < FRONT) {
    float ring = abs(radius - CORRIDOR);
    vec2 light = vec2(0.6, 0.2) + vec2(0.26, 0.42) * exp(-ring / 0.5) + vec2(0.1, 0.16) * exp(-ring / 1.6);
    return light * occlude(radius - CORE, 0.5, 0.4);
  }
  float isOpen = step(0.5, getOpenArea(angle));
  float daylight = exp(-(GLAZING - radius) / 4.2);
  float inside = smoothstep(FRONT + 0.7, FRONT + 1.0, radius) * smoothstep(GLAZING - 0.7, GLAZING - 1.0, radius);
  float line = exp(-getLineGap(radius, angle) / 0.4) * inside * (1.0 - isOpen);
  vec2 light = vec2(0.58, 0.2) + vec2(0.34, 0.02) * daylight + vec2(0.18, 0.36) * line;
  return light * occlude(getWallGap(angle) * radius - 0.07, 0.5, 0.35);
}

/** 影の図のざらつきをならす */
vec2 getShadow() {
  vec2 sum = vec2(0.0);
  float total = 0.0;
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      float weight = exp(-float(x * x + y * y) / 3.0);
      sum += texture2D(shadow, vUv + vec2(x, y) * texel).rg * weight;
      total += weight;
    }
  }
  return sum / total;
}

void main() {
  vec2 spot = (vUv - 0.5) * ${toFloat(SHADE_REACH * 2)};
  float radius = length(spot);
  float angle = getAngle(spot);
  vec2 light;
  if (isCeiling) {
    light = getCeiling(spot, radius, angle);
  } else {
    vec2 open = getShadow();
    // 家具の下も真っ黒にはしない。壁や天井で跳ね返った光が回り込む
    light = getFloor(spot, radius, angle) * mix(0.36, 1.0, open.r);
    light.r += getSunlight(spot) * open.g * 0.85;
  }
  gl_FragColor = vec4(light * 0.5, 0.0, 1.0);
}
`
