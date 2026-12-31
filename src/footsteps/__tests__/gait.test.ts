import { describe, expect, it } from 'vitest'
import { advanceWalk, chooseGait, createWalk, type Movement } from '../gait'

const createMovement = (changes: Partial<Movement> = {}): Movement => ({
  position: { x: 0, y: 0, z: 0 },
  direction: { x: 0, z: -1 },
  horizontalSpeed: 5,
  verticalSpeed: 0,
  rotation: { yaw: 0, pitch: 0 },
  isGrounded: true,
  isJumping: false,
  ...changes,
})

/** speed で歩き続けて、足が着いた時刻を集める */
const walkFor = (seconds: number, speed: number, gait = chooseGait(createMovement())) => {
  const walk = createWalk()
  const frame = 1 / 60
  const steps: { seconds: number; isLeftFoot: boolean }[] = []
  for (let index = 0; index * frame < seconds; index++) {
    const position = { x: 0, z: -index * frame * speed }
    if (advanceWalk(walk, position, gait, frame)) {
      steps.push({ seconds: (index + 1) * frame, isLeftFoot: walk.isLeftFoot })
    }
  }
  return steps
}

describe('chooseGait', () => {
  it('止まっている間と飛んでいる間は歩いていない', () => {
    expect(chooseGait(createMovement({ horizontalSpeed: 0 }))).toBeNull()
    expect(chooseGait(createMovement({ isFlying: true }))).toBeNull()
  })

  it('進む向きで歩き方が変わり、斜めは前後を優先する', () => {
    expect(chooseGait(createMovement())).toBe('forward')
    expect(chooseGait(createMovement({ direction: { x: 0, z: 1 } }))).toBe('backward')
    expect(chooseGait(createMovement({ direction: { x: -1, z: 0 } }))).toBe('sideways')
    expect(chooseGait(createMovement({ direction: { x: 0.7, z: 0.7 } }))).toBe('backward')
  })

  it('三人称では、どちらへ進んでも前へ走る', () => {
    expect(chooseGait(createMovement({ direction: { x: 0, z: 1 } }), true)).toBe('forward')
  })

  it('しゃがんでいれば、しゃがみ歩きになる', () => {
    expect(chooseGait(createMovement({ isCrouching: true }), true)).toBe('crouching')
  })
})

describe('advanceWalk', () => {
  it('アバターの足が床に着く時刻に、左右交互に鳴る', () => {
    const steps = walkFor(1.6, 5)
    expect(steps.map(({ isLeftFoot }) => isLeftFoot)).toEqual([true, false, true, false])
    const expected = [0.254, 0.671, 1.087, 1.504]
    for (const [index, { seconds }] of steps.entries()) {
      expect(Math.abs(seconds - expected[index])).toBeLessThan(1 / 60 + 1e-6)
    }
  })

  it('走っても歩数は変わらない（アバターの動きの速さが変わらないため）', () => {
    expect(walkFor(3, 7.5)).toHaveLength(walkFor(3, 5).length)
  })

  it('壁に向かって歩いて進めない間は鳴らない', () => {
    expect(walkFor(3, 0)).toHaveLength(0)
  })

  it('止まって歩き直すと、最初の一歩から数え直す', () => {
    const walk = createWalk()
    advanceWalk(walk, { x: 0, z: 0 }, 'forward', 0.2)
    expect(advanceWalk(walk, { x: 1, z: 0 }, null, 0.1)).toBe(false)
    expect(advanceWalk(walk, { x: 1, z: 0 }, 'forward', 0.2)).toBe(false)
    expect(advanceWalk(walk, { x: 2, z: 0 }, 'forward', 0.1)).toBe(true)
  })

  it('しばらく止まっていた画面が動き出しても、鳴るのは 1 回だけ', () => {
    const walk = createWalk()
    advanceWalk(walk, { x: 0, z: 0 }, 'forward', 0.01)
    expect(advanceWalk(walk, { x: 9, z: 0 }, 'forward', 5)).toBe(true)
    expect(advanceWalk(walk, { x: 9.1, z: 0 }, 'forward', 0.01)).toBe(false)
  })
})
