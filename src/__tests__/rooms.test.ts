import { describe, expect, it } from 'vitest'
import { CORRIDOR_MIDDLE, ROOM_MIDDLE, STAGE, TOWER } from '../constants'
import { fromHall, toHall } from '../hall'
import { BOOTH, BOOTH_HALL, BOOTHS } from '../booths'
import { at, degrees } from '../polar'
import { ROWS } from '../components/StageRoom/constants'
import {
  decideVolume,
  findPlace,
  getPlaceName,
  LOBBY,
  MEETING_ROOMS,
  OFFICE_ROOM,
  type Place,
  reachesArea,
  STAGE_ROOM,
} from '../rooms'

const inRoomA: Place = { area: MEETING_ROOMS[0], onStage: false, hasMic: false }
const inRoomB: Place = { area: MEETING_ROOMS[1], onStage: false, hasMic: false }
const onStage: Place = { area: STAGE_ROOM, onStage: true, hasMic: false }
const inAudience: Place = { area: STAGE_ROOM, onStage: false, hasMic: false }
const inOffice: Place = { area: OFFICE_ROOM, onStage: false, hasMic: false }
const inBooth: Place = { area: BOOTHS[0], onStage: false, hasMic: false }
const inNextBooth: Place = { area: BOOTHS[1], onStage: false, hasMic: false }
const withMic: Place = { area: STAGE_ROOM, onStage: false, hasMic: true }

/** 建物の中心からの距離と、北から時計回りの角度（度）で、床の位置を決める */
const spot = (radius: number, angle: number) => {
  const [x, , z] = at(radius, degrees(angle))
  return { x, z }
}

/** スクリーンの真下からの位置（x が廊下側、z が客席側）で、発表ステージの部屋の中を決める */
const hallSpot = (hallX: number, hallZ: number) => {
  const [x, , z] = fromHall(hallX, hallZ)
  return { x, z }
}

describe('toHall', () => {
  it('fromHall と行き来できる', () => {
    const hall = toHall(hallSpot(-2.5, 9))
    expect(hall.x).toBeCloseTo(-2.5)
    expect(hall.z).toBeCloseTo(9)
  })
})

describe('findPlace', () => {
  it('会議室の中なら、その部屋を返す', () => {
    expect(findPlace(spot(ROOM_MIDDLE, -5))).toEqual(inRoomA)
    expect(findPlace(spot(ROOM_MIDDLE, 25))).toEqual(inRoomB)
  })

  it('発表ステージの部屋は、壇上と客席を分ける', () => {
    expect(findPlace(spot(ROOM_MIDDLE, 125))).toEqual(onStage)
    expect(findPlace(spot(ROOM_MIDDLE, 80))).toEqual(inAudience)
  })

  it('壇に上がる途中の段は、まだ客席', () => {
    for (const x of [-4.5, 0, 3]) {
      expect(findPlace(hallSpot(x, STAGE.depth + 0.1))).toEqual(inAudience)
      expect(findPlace(hallSpot(x, STAGE.depth - 0.1))).toEqual(onStage)
    }
  })

  it('客席は、いちばん後ろの列まで客席', () => {
    for (const { z } of ROWS) expect(findPlace(hallSpot(-2, z))).toEqual(inAudience)
  })

  it('執務室', () => {
    expect(findPlace(spot(ROOM_MIDDLE, -65))).toEqual(inOffice)
    expect(findPlace(spot(ROOM_MIDDLE, -130))).toEqual(inOffice)
  })

  it('ボックス席は、ベンチと机の上も、机の横に立った所も、その席', () => {
    BOOTHS.forEach((booth) => {
      const place: Place = { area: booth, onStage: false, hasMic: false }
      // 立った人は、体の幅の分だけ机から離れる
      for (const radius of [BOOTH.inner - 0.5, ROOM_MIDDLE + 4, BOOTH.outer - 0.1]) {
        for (const ratio of [0.05, 0.5, 0.95]) {
          const [x, , z] = at(radius, booth.from + (booth.to - booth.from) * ratio)
          expect(findPlace({ x, z })).toEqual(place)
        }
      }
    })
  })

  it('ボックス席の手前のソファと、席と席の間は、どの席でもない', () => {
    for (const angle of [-55, -48, -40, -32, -25])
      for (const radius of [TOWER.front + 1, 16.8, 18.6])
        expect(findPlace(spot(radius, angle))).toEqual(LOBBY)
    const [first, second] = BOOTHS
    const [x, , z] = at(BOOTH.inner + 0.5, (first.to + second.from) / 2)
    expect(findPlace({ x, z })).toEqual(LOBBY)
  })

  it('ボックス席は、区画の中に収まり、左右に人が通れる', () => {
    expect((BOOTHS[0].from - BOOTH_HALL.from) * BOOTH.inner).toBeGreaterThan(1.4)
    expect((BOOTH_HALL.to - BOOTHS[BOOTHS.length - 1].to) * BOOTH.inner).toBeGreaterThan(1.4)
  })

  it('受付・廊下・ラウンジは、どれも部屋の外', () => {
    expect(findPlace({ x: 0, z: 0 })).toEqual(LOBBY)
    expect(findPlace(spot(5, 180))).toEqual(LOBBY)
    for (const angle of [-90, -40, -5, 25, 90])
      expect(findPlace(spot(CORRIDOR_MIDDLE, angle))).toEqual(LOBBY)
    for (const angle of [140, 180, -140]) expect(findPlace(spot(ROOM_MIDDLE, angle))).toEqual(LOBBY)
  })

  it('マイクが効くのは、発表ステージの部屋の中だけ', () => {
    expect(findPlace(spot(ROOM_MIDDLE, 80), true)).toEqual(withMic)
    expect(findPlace(spot(ROOM_MIDDLE, -5), true)).toEqual(inRoomA)
    expect(findPlace(spot(21, -50.4), true)).toEqual(inBooth)
    expect(findPlace(spot(ROOM_MIDDLE, 180), true)).toEqual(LOBBY)
  })

  it('位置がまだ分からない人はロビーと同じ扱い', () => {
    expect(findPlace(undefined)).toEqual(LOBBY)
  })

  it('廊下との境目は、ガラスとドアの線', () => {
    for (const [angle, place] of [
      [-5, inRoomA],
      [25, inRoomB],
      [80, inAudience],
      [-90, inOffice],
    ] as const) {
      expect(findPlace(spot(TOWER.front - 0.01, angle))).toEqual(LOBBY)
      expect(findPlace(spot(TOWER.front + 0.01, angle))).toEqual(place)
    }
  })

  it('部屋どうしの境目は、間の壁', () => {
    expect(
      [-134, -61, -59, -21, -19, 9, 11, 39, 41, 134].map((angle) =>
        findPlace(spot(ROOM_MIDDLE, angle)),
      ),
    ).toEqual([
      inOffice,
      inOffice,
      LOBBY,
      LOBBY,
      inRoomA,
      inRoomA,
      inRoomB,
      inRoomB,
      inAudience,
      onStage,
    ])
  })
})

describe('reachesArea', () => {
  it('発表ステージの、マイクを持っていない客席だけ、スイッチで変わる', () => {
    for (const place of [LOBBY, inRoomA, inOffice, inBooth, onStage, withMic]) {
      expect(reachesArea(place, true)).toBe(true)
      expect(reachesArea(place, false)).toBe(true)
    }
    expect(reachesArea(inAudience, true)).toBe(true)
    expect(reachesArea(inAudience, false)).toBe(false)
  })
})

describe('decideVolume', () => {
  /** 客席の声のスイッチがオンでもオフでも変わらないもの */
  const decide = (mine: Place, theirs: Place) => {
    const volume = decideVolume(mine, theirs, true)
    expect(decideVolume(mine, theirs, false)).toBe(volume)
    return volume
  }

  it('同じ会議室なら最大', () => {
    expect(decide(inRoomA, inRoomA)).toBe(1)
  })

  it('同じボックス席なら最大。隣の席とは、仕切りの壁が無くても聞こえない', () => {
    expect(decide(inBooth, inBooth)).toBe(1)
    expect(decide(inBooth, inNextBooth)).toBe(0)
    expect(decide(inNextBooth, inBooth)).toBe(0)
  })

  it('違う部屋どうしは聞こえない', () => {
    expect(decide(inRoomA, inRoomB)).toBe(0)
    expect(decide(inRoomB, onStage)).toBe(0)
  })

  it('部屋やボックス席とロビーは、どちらからも聞こえない', () => {
    for (const place of [inRoomA, onStage, inAudience, withMic, inOffice, inBooth]) {
      expect(decide(place, LOBBY)).toBe(0)
      expect(decide(LOBBY, place)).toBe(0)
    }
  })

  it('2 人ともロビーなら上書きしない', () => {
    expect(decide(LOBBY, LOBBY)).toBeUndefined()
  })

  it('2 人とも執務室なら上書きせず、ほかの部屋の声は聞こえない', () => {
    expect(decide(inOffice, inOffice)).toBeUndefined()
    expect(decide(inOffice, inRoomA)).toBe(0)
    expect(decide(inRoomA, inOffice)).toBe(0)
    expect(decide(inOffice, onStage)).toBe(0)
  })

  it('壇上の人の声は、客席にも、ほかの壇上の人にも最大で届く', () => {
    expect(decide(inAudience, onStage)).toBe(1)
    expect(decide(onStage, onStage)).toBe(1)
  })

  it('客席の人の声は、スイッチがオンなら、壇上にもほかの客席にも最大で届く', () => {
    for (const mine of [onStage, inAudience, withMic]) {
      expect(decideVolume(mine, inAudience, true)).toBe(1)
    }
  })

  it('スイッチがオフなら、客席の人の声は、マイクを持った人も含めてだれにも聞こえない', () => {
    for (const mine of [onStage, inAudience, withMic]) {
      expect(decideVolume(mine, inAudience, false)).toBe(0)
    }
  })

  it('客席でマイクを持った人の声は、壇上にも、ほかの客席にも最大で届く', () => {
    expect(decide(onStage, withMic)).toBe(1)
    expect(decide(inAudience, withMic)).toBe(1)
  })

  it('マイクを持った人にも、壇上の人の声は最大で届く', () => {
    expect(decide(withMic, onStage)).toBe(1)
  })
})

describe('getPlaceName', () => {
  it('発表ステージだけ、壇上・マイク・客席を言い分ける', () => {
    expect(
      [LOBBY, inRoomA, inOffice, inBooth, onStage, withMic, inAudience].map(getPlaceName),
    ).toEqual([
      'Lobby',
      '01 Meeting',
      '04 Work',
      'Booth 1',
      'Stage・壇上',
      'Stage・マイク',
      'Stage・客席',
    ])
  })
})
