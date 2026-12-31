import { describe, expect, it } from 'vitest'
import { FILM, FILM_HALF_HEIGHT, getFilmThickness } from '../shading/film'

describe('ガラスの白い線', () => {
  it('真ん中がいちばん太く、上下の端へ向かって同じように細くなる', () => {
    expect(getFilmThickness(0)).toBeCloseTo(FILM.thickest)
    expect(getFilmThickness(3)).toBeLessThan(getFilmThickness(2))
    expect(getFilmThickness(-4)).toBeCloseTo(getFilmThickness(4))
  })

  it('線どうしがくっつかず、端の線も消えない', () => {
    const last = (FILM.lines - 1) / 2
    for (let offset = -last; offset <= last; offset++) {
      expect(getFilmThickness(offset)).toBeGreaterThan(0.002)
      expect(getFilmThickness(offset)).toBeLessThan(FILM.pitch)
    }
  })

  it('立っている人の顔（1.45m より上）は隠さない', () => {
    expect(FILM.center + FILM_HALF_HEIGHT).toBeLessThanOrEqual(1.45)
  })
})
