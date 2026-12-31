import { AdditiveBlending, DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { COLORS } from './constants'
import { withFilmLines } from './shading/film'
import { withBakedLight } from './shading/look'
import { CEILING_LIGHT, FLOOR_LIGHT } from './shading/targets'
import { GLARE, HALO_MAP, INTERIOR_MAP, SHADES, SURFACES } from './surfaces'

/**
 * 使い回す素材。色は部品の頂点に付けておき、質感の種類だけ素材を分ける。
 * まわりの映り込みは素材ごとに渡す。シーン全体に渡すと、アバターの見え方まで変わってしまう
 */
const environment = { envMap: INTERIOR_MAP, envMapIntensity: 0.55 } as const

export const MATERIALS = {
  /** 塗装・樹脂 */
  painted: new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...environment }),
  /** 木の家具 */
  wood: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    map: SURFACES.grain.map,
    ...environment,
  }),
  /** 板張りの床 */
  planks: withBakedLight(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      map: SURFACES.wood.map,
      aoMap: FLOOR_LIGHT.texture,
      ...environment,
    }),
  ),
  /** 布 */
  fabric: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    map: SURFACES.fabric.map,
    side: DoubleSide,
  }),
  /** 葉。薄い板 1 枚なので、裏からも見せる */
  leaf: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    side: DoubleSide,
    ...environment,
  }),
  metal: new MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 0.3,
    envMap: INTERIOR_MAP,
    envMapIntensity: 1.25,
  }),
  carpet: withBakedLight(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      map: SURFACES.carpet.map,
      aoMap: FLOOR_LIGHT.texture,
    }),
    { keepsHue: true },
  ),
  /** 磨いた石の床。窓や照明がほのかに映り込む */
  tile: withBakedLight(
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.4,
      map: SURFACES.tile.map,
      aoMap: FLOOR_LIGHT.texture,
    }),
    { reflection: 0.8 },
  ),
  /** 天井は下からの弱い光しか受けないので、光の計算をせず、明るさの図だけで見せる */
  ceiling: withBakedLight(
    new MeshBasicMaterial({
      vertexColors: true,
      map: SURFACES.ceiling.map,
      aoMap: CEILING_LIGHT.texture,
    }),
  ),
  plaster: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    map: SURFACES.plaster.map,
    aoMap: SHADES.wall,
    ...environment,
  }),
  plywood: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    map: SURFACES.plywood.map,
    aoMap: SHADES.wallPlain,
    ...environment,
  }),
  /** 窓のガラス */
  windowGlass: new MeshBasicMaterial({
    color: COLORS.glass,
    alphaMap: GLARE.map,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
  }),
  /** 部屋の前のガラス。光の当たり方で色が変わると、裏から見たときに映り込みが影のように暗くなる */
  frontGlass: new MeshBasicMaterial({
    color: COLORS.glass,
    alphaMap: GLARE.map,
    side: DoubleSide,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }),
  /** 向こうの人影がぼんやり分かるだけの、縦の溝が入ったガラス */
  reededGlass: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    map: SURFACES.reeded.map,
    alphaMap: SURFACES.reeded.map,
    side: DoubleSide,
    // 裏と表を別々に描くと、2 倍の手間がかかる
    forceSinglePass: true,
    transparent: true,
    opacity: 0.96,
    ...environment,
  }),
  /** ガラスに貼った白い線 */
  film: withFilmLines(
    new MeshBasicMaterial({
      color: '#f1f3f2',
      side: DoubleSide,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  ),
  /** 小物の下の陰。濃さは頂点の色に持たせる */
  contact: new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  /** 受付の天井に映る、出口の向こうの景色 */
  mirroredView: new MeshBasicMaterial({ vertexColors: true }),
  /** 受付の天井に映る床 */
  mirroredFloor: new MeshBasicMaterial({ color: '#7d7f80', map: SURFACES.tile.map }),
  /** ラウンジの丸いランプ */
  lampShade: new MeshBasicMaterial({ vertexColors: true }),
  /** ランプの下に落ちる光。夜だけ見せる */
  lampPool: new MeshBasicMaterial({
    color: '#ffb868',
    map: HALO_MAP,
    blending: AdditiveBlending,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  }),
  /** 壁を撫でる光。色は、照明に近い所ほど明るくしておく */
  wash: new MeshBasicMaterial({
    vertexColors: true,
    color: '#6b6b6b',
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  }),
  /** 案内や画面。光の当たり方でも、昼と夜でも色を変えない */
  sign: new MeshBasicMaterial({ vertexColors: true }),
  /** 照明。光の当たり方で色を変えない */
  light: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
} as const
