import type { Material } from 'three'
import { toFloat } from './glsl'

/** ガラスに貼った白い線。真ん中ほど太くして、ガラスがあると分かるようにする */
export const FILM = { center: 1.12, lines: 13, pitch: 0.05, thickest: 0.034 } as const
export const FILM_HALF_HEIGHT = (FILM.lines / 2) * FILM.pitch

/** 真ん中から offset 本目の線の太さ */
export const getFilmThickness = (offset: number) =>
  FILM.thickest * (1 - Math.min(1, Math.abs(offset) / (FILM.lines / 2)) ** 1.3 * 0.86)

const LINES = /* glsl */ `
float getFilmThickness(float offset) {
  return ${toFloat(FILM.thickest)} * (1.0 - pow(min(1.0, abs(offset) / ${toFloat(FILM.lines / 2)}), 1.3) * 0.86);
}
/** 線で隠れる割合。遠くで線が 1 ピクセルより細かくなったら、ならした濃さの帯にして、ちらつかせない */
float getFilm(float y) {
  float offset = (y - ${toFloat(FILM.center)}) / ${toFloat(FILM.pitch)};
  float index = clamp(floor(offset + 0.5), ${toFloat(-(FILM.lines - 1) / 2)}, ${toFloat((FILM.lines - 1) / 2)});
  float pixel = max(fwidth(y), 1e-5);
  float thickness = getFilmThickness(index);
  float away = abs(offset - index) * ${toFloat(FILM.pitch)};
  float line = clamp((thickness * 0.5 - away) / pixel + 0.5, 0.0, 1.0) * min(1.0, thickness / pixel);
  float even = getFilmThickness(offset) / ${toFloat(FILM.pitch)};
  return mix(line, even, smoothstep(0.22, 0.6, pixel / ${toFloat(FILM.pitch)}));
}
`

/** 線は形にせず、1 枚の帯の上に計算で描く */
export const withFilmLines = <T extends Material>(material: T): T => {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying float vFilm;\n${shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n  vFilm = transformed.y;',
    )}`
    shader.fragmentShader = `varying float vFilm;\n${LINES}\n${shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n  diffuseColor.a *= getFilm(vFilm);',
    )}`
  }
  material.customProgramCacheKey = () => 'film-lines'
  return material
}
