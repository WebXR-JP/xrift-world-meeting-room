import { useFrame } from '@react-three/fiber'
import { useUsers, useWorldAudio } from '@xrift/world-components'
import { useCallback, useEffect, useRef } from 'react'
import { findFloor, isTouching } from '../footsteps/floor'
import { advanceWalk, chooseGait, createWalk, type Movement, type Walk } from '../footsteps/gait'
import {
  CROUCHING_RATE,
  getTheirPan,
  getTheirVolume,
  OWN_PAN,
  OWN_VOLUME,
} from '../footsteps/hearing'
import { createAllStepBuffers, type StepBuffers } from '../footsteps/sound'

/** 自分の体からカメラがこれより離れていれば、三人称で見ている（メートル） */
const THIRD_PERSON_DISTANCE = 0.8

/** 同じ音が続くと機械のように聞こえるので、一歩ごとに高さと大きさを少し変える */
const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount

/**
 * 歩いた人の足音を、床の素材に合わせて鳴らす。
 * 位置はもともと全員に同期されているので、それぞれの端末が、見えている人の動きから足音を決める
 */
export const useFootsteps = () => {
  const { remoteUsers, getLocalMovement, getMovement } = useUsers()
  const { getContext, getDestination } = useWorldAudio()
  const ownWalkRef = useRef(createWalk())
  const theirWalksRef = useRef(new Map<string, Walk>())
  const stepCountRef = useRef(0)
  const buffersRef = useRef<StepBuffers>(null)

  // 歩き出した瞬間に引っかからないよう、音は入ったときに作っておく
  useEffect(() => {
    buffersRef.current = createAllStepBuffers()
  }, [])

  useEffect(() => {
    const ids = new Set(remoteUsers.map(({ id }) => id))
    for (const id of theirWalksRef.current.keys()) {
      if (!ids.has(id)) theirWalksRef.current.delete(id)
    }
  }, [remoteUsers])

  const play = useCallback(
    ({ x, y, z }: Movement['position'], volume: number, pan: number) => {
      const context = getContext()
      // 止まっている間に鳴らすと、動き出したときにまとめて鳴る
      if (context.state !== 'running') return
      const floor = findFloor({ x, z })
      const buffers = buffersRef.current?.[floor.kind]
      if (!buffers || !isTouching(floor, y)) return
      stepCountRef.current += 1 + Math.floor(Math.random() * (buffers.length - 1))

      const source = context.createBufferSource()
      source.buffer = buffers[stepCountRef.current % buffers.length]
      source.playbackRate.value = vary(0.06)
      const gain = context.createGain()
      gain.gain.value = volume * vary(0.15)
      const panner = context.createStereoPanner()
      panner.pan.value = pan
      source.connect(gain).connect(panner).connect(getDestination())
      source.start()
    },
    [getContext, getDestination],
  )

  useFrame(({ camera }, delta) => {
    const mine: Movement = getLocalMovement()
    const ownWalk = ownWalkRef.current
    // カメラの姿勢の行列。0・2 番目が右の向き、12・14 番目が位置
    const view = camera.matrixWorld.elements
    const right = { x: view[0], z: view[2] }
    const isThirdPerson =
      Math.hypot(view[12] - mine.position.x, view[14] - mine.position.z) > THIRD_PERSON_DISTANCE

    if (advanceWalk(ownWalk, mine.position, chooseGait(mine, isThirdPerson), delta)) {
      const volume = OWN_VOLUME * (mine.isCrouching ? CROUCHING_RATE : 1)
      play(mine.position, volume, ownWalk.isLeftFoot ? -OWN_PAN : OWN_PAN)
    }

    for (const { id } of remoteUsers) {
      const theirs: Movement | undefined = getMovement(id)
      if (!theirs) continue
      const walk = theirWalksRef.current.get(id) ?? createWalk()
      theirWalksRef.current.set(id, walk)
      if (!advanceWalk(walk, theirs.position, chooseGait(theirs), delta)) continue

      const volume = getTheirVolume(mine.position, theirs.position)
      if (volume === 0) continue
      const pan = getTheirPan(mine.position, theirs.position, right)
      play(theirs.position, volume * (theirs.isCrouching ? CROUCHING_RATE : 1), pan)
    }
  })
}
