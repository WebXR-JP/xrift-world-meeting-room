import { useFrame } from '@react-three/fiber'
import { useCallback, useRef } from 'react'
import { type Group, SphereGeometry } from 'three'
import { useNightfall } from '../../hooks/useNightfall'
import { addBuildings, addDistantCity, addTrees, createBuildings } from './city'
import { createFacadeTexture, createRoomTexture } from './facades'
import { addGround } from './ground'
import { createGroundLightTexture } from './groundLights'
import { createGroundTexture } from './groundMap'
import { addHighway } from './highway'
import { addBridge } from './landmarks'
import { createLights } from './lights'
import { createCityMaterial, createLightMaterial, createSkyMaterial } from './materials'
import { createMountains } from './mountains'
import { addNightLights } from './nightLights'
import { createPlan } from './plan'
import { createQuads } from './quads'
import { setSkyNight } from './skyColor'
import { addSkytree } from './skytree'
import { addTokyoTower } from './tokyoTower'
import { addTowers } from './towers'
import { createTraffic } from './traffic/cars'
import { createCarLampMaterial, createCarMaterial, TRAFFIC_TIME } from './traffic/materials'

const createSkyline = () => {
  const plan = createPlan()
  const buildings = createBuildings(plan.lots)
  const city = createQuads()
  const lights = createLights()
  addBuildings(city, buildings)
  addTrees(city, plan.parks)
  addDistantCity(city)
  addTowers(city)
  addHighway(city, lights)
  addTokyoTower(city)
  addBridge(city)
  addSkytree(city)
  addNightLights(lights, plan, buildings)
  const traffic = createTraffic(plan.roads)
  const ground = createQuads()
  addGround(ground)
  return {
    city: {
      geometry: city.build(),
      material: createCityMaterial(createFacadeTexture(), createRoomTexture()),
    },
    ground: {
      geometry: ground.build(),
      material: createCityMaterial(
        createGroundTexture(plan, buildings),
        createGroundLightTexture(plan, buildings),
        true,
      ),
    },
    sky: { geometry: new SphereGeometry(960, 48, 24), material: createSkyMaterial() },
    mountains: createMountains(),
    lights: { geometry: lights.build(), material: createLightMaterial() },
    cars: { geometry: traffic.bodies, material: createCarMaterial(traffic.map) },
    carLamps: { geometry: traffic.lamps, material: createCarLampMaterial(traffic.map) },
  }
}

const { city, ground, sky, mountains, lights, cars, carLamps } = createSkyline()

interface Props {
  isNight: boolean
}

/**
 * 窓の外の景色。六本木から見た東京を、方角を合わせて縮めたもの。
 * 部屋の中を先に描いてから、窓に見えている所だけを描く
 */
export const Skyline = ({ isNight }: Props) => {
  const lightsRef = useRef<Group>(null)

  const applyNight = useCallback((night: number) => {
    setSkyNight(night)
    if (lightsRef.current) lightsRef.current.visible = night > 0
  }, [])
  useNightfall(isNight, applyNight)

  // 車を走らせ、航空障害灯を点滅させる
  useFrame(({ clock }) => {
    TRAFFIC_TIME.value = clock.elapsedTime
    lights.material.uniforms.time.value = clock.elapsedTime
  })

  return (
    <>
      <mesh {...city} frustumCulled={false} renderOrder={1} />
      <mesh {...cars} frustumCulled={false} renderOrder={1} />
      <mesh {...ground} frustumCulled={false} renderOrder={2} />
      <mesh {...sky} frustumCulled={false} renderOrder={3} />
      {/* 透ける物は後から描かれる。窓ガラスよりは先に描く */}
      <mesh {...mountains} frustumCulled={false} renderOrder={-2} />
      <group ref={lightsRef} visible={false}>
        <mesh {...lights} frustumCulled={false} renderOrder={-1} />
        <mesh {...carLamps} frustumCulled={false} renderOrder={-1} />
      </group>
    </>
  )
}
