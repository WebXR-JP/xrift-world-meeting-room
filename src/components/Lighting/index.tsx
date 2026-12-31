import { useThree } from '@react-three/fiber'
import { type ReactNode, useCallback, useLayoutEffect, useRef } from 'react'
import { type DirectionalLight, type Group, type HemisphereLight, MathUtils } from 'three'
import { useNightfall } from '../../hooks/useNightfall'
import { bakeLight } from '../../shading/bake'
import { LIGHT_COLORS, LIGHTS, setMaterialsNight } from './nightLook'

interface Props {
  isNight: boolean
  /** 部屋にある物。動く物には castShadow を付けない（影だけがその場に残る） */
  children: ReactNode
}

/**
 * 部屋の明るさ。床と天井の細かい明暗と家具の影は、はじめに 1 回だけ図に焼き込んで使い回す（shading）。
 * ここの照明は影を落とさない。アバターの影も付かない
 */
export const Lighting = ({ isNight, children }: Props) => {
  const gl = useThree((state) => state.gl)
  const worldRef = useRef<Group>(null)
  const lightRef = useRef<DirectionalLight>(null)
  const ambientRef = useRef<HemisphereLight>(null)

  useLayoutEffect(() => {
    if (worldRef.current) bakeLight(gl, worldRef.current)
  }, [gl])

  const applyNight = useCallback((night: number) => {
    setMaterialsNight(night)
    if (!lightRef.current || !ambientRef.current) return
    const { hemisphere, directional } = LIGHTS
    lightRef.current.intensity = MathUtils.lerp(...directional.intensity, night)
    lightRef.current.color.lerpColors(...LIGHT_COLORS.directional, night)
    ambientRef.current.intensity = MathUtils.lerp(...hemisphere.intensity, night)
    ambientRef.current.color.lerpColors(...LIGHT_COLORS.hemisphere, night)
    ambientRef.current.groundColor.lerpColors(...LIGHT_COLORS.ground, night)
  }, [])
  useNightfall(isNight, applyNight)

  return (
    <group ref={worldRef}>
      {/* 下からの光を暗くして、物の下側に陰を作る */}
      <hemisphereLight ref={ambientRef} />
      <directionalLight ref={lightRef} position={[4, 26, 7]} />
      {children}
    </group>
  )
}
