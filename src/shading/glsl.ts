import { BOOTH_HALL } from '../booths'
import { CORRIDOR_MIDDLE, OPENINGS, TOWER, WALLS } from '../constants'

/** シェーダーに埋め込む数。整数でも小数点を付ける */
export const toFloat = (value: number) => value.toFixed(5)
export const toList = (values: readonly number[]) => values.map(toFloat).join(', ')
const WALL_ANGLES = Object.values(WALLS)

/** フロアの間取り。床と天井の明るさの図と、床の映り込みで使う */
export const FLOORPLAN = /* glsl */ `
const float SHELF = ${toFloat(TOWER.shelfFront)};
const float CORE = ${toFloat(TOWER.core)};
const float FRONT = ${toFloat(TOWER.front)};
const float GLAZING = ${toFloat(TOWER.glazing)};
const float HEIGHT = ${toFloat(TOWER.height)};
const float CORRIDOR = ${toFloat(CORRIDOR_MIDDLE)};
const float OPENING = ${toFloat(OPENINGS.halfArc)};
const float LOUNGE = ${toFloat(WALLS.stageEnd)};
const float LINE_STEP = 0.1745329;

/** 真ん中から見た角度。0 が奥（-z）、90 度が右（+x） */
float getAngle(vec2 spot) { return atan(spot.x, -spot.y); }
float getGap(float a, float b) { return abs(atan(sin(a - b), cos(a - b))); }
float near(float away, float reach) { return exp(-(away / reach) * (away / reach)); }

/** いちばん近い、部屋を分ける壁までの角度 */
float getWallGap(float angle) {
  float walls[${WALL_ANGLES.length}] = float[${WALL_ANGLES.length}](${toList(WALL_ANGLES)});
  float gap = 9.0;
  for (int i = 0; i < ${WALL_ANGLES.length}; i++) gap = min(gap, getGap(angle, walls[i]));
  return gap;
}

/** いちばん近い、受付の出口までの角度 */
float getOpeningGap(float angle) {
  float openings[3] = float[3](${toList(OPENINGS.angles)});
  float gap = 9.0;
  for (int i = 0; i < 3; i++) gap = min(gap, getGap(angle, openings[i]));
  return gap;
}

/** 仕切りの無い所。ラウンジなら 1、ボックス席の区画なら 2、部屋なら 0 */
float getOpenArea(float angle) {
  if (abs(angle) > LOUNGE) return 1.0;
  return angle > ${toFloat(BOOTH_HALL.from)} && angle < ${toFloat(BOOTH_HALL.to)} ? 2.0 : 0.0;
}

/** 天井の放射状の照明までの距離 */
float getLineGap(float radius, float angle) {
  return getGap(angle, floor(angle / LINE_STEP + 0.5) * LINE_STEP) * radius;
}
`
