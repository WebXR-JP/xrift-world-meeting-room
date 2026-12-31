import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils } from 'three'

/** 昼と夜が入れ替わるのにかかる秒数 */
const SECONDS = 2.4

/** 夜の深さ（0 で昼、1 で夜）をゆっくり変える。変わっている間だけ apply を呼ぶ */
export const useNightfall = (isNight: boolean, apply: (night: number) => void) => {
  const progressRef = useRef<number>(null)

  useFrame((_, delta) => {
    const goal = isNight ? 1 : 0
    const progress = progressRef.current
    if (progress === goal) return
    const step = delta / SECONDS
    // 入ったときは待たせずに、その時刻の景色から始める
    progressRef.current =
      progress === null ? goal : MathUtils.clamp(progress + (isNight ? step : -step), 0, 1)
    apply(MathUtils.smoothstep(progressRef.current, 0, 1))
  })
}
