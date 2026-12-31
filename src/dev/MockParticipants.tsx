import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import {
  BillboardY,
  type PlayerMovement,
  type User,
  UsersProvider,
  useUsers,
  type VoiceVolumeOverrideContextValue,
  VoiceVolumeOverrideProvider,
} from '@xrift/world-components'
import { type ReactNode, Suspense, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { BOOTHS } from '../booths'
import { CORRIDOR_MIDDLE, ROOM_MIDDLE, STAGE_FLOOR_Y } from '../constants'
import { fromHall } from '../hall'
import { at, degrees } from '../polar'
import { findPlace, MEETING_ROOMS } from '../rooms'

interface MockUser {
  user: User
  /** 経過秒から、床の上の位置（x, z）を返す */
  getPosition: (seconds: number) => [number, number]
}

const createUser = (id: string, displayName: string): User => ({
  id,
  displayName,
  avatarUrl: null,
  isGuest: false,
})

const toFloor = (radius: number, angle: number): [number, number] => {
  const [x, , z] = at(radius, angle)
  return [x, z]
}

const toHallFloor = (hallX: number, hallZ: number): [number, number] => {
  const [x, , z] = fromHall(hallX, hallZ)
  return [x, z]
}

/** 廊下から入り口を通って会議室 01 に入り、同じ道を戻る（12 秒で 1 往復） */
const walkThroughDoor = (seconds: number): [number, number] => {
  const phase = (seconds % 12) / 12
  const progress = phase < 0.5 ? phase * 2 : 2 - phase * 2
  return toFloor(CORRIDOR_MIDDLE + progress * 4, MEETING_ROOMS[0].entrance.angle)
}

const MOCK_USERS: MockUser[] = [
  {
    user: createUser('mock-lobby', 'ラウンジの人'),
    getPosition: () => toFloor(ROOM_MIDDLE - 1.8, degrees(178)),
  },
  {
    user: createUser('mock-office', '執務室の人'),
    getPosition: () => toFloor(ROOM_MIDDLE, degrees(-87.5)),
  },
  {
    user: createUser('mock-room-a', '会議室 1 の人'),
    getPosition: () => toFloor(ROOM_MIDDLE + 2.4, degrees(-10)),
  },
  {
    user: createUser('mock-room-b', '会議室 2 の人（長い名前の例）'),
    getPosition: () => toFloor(ROOM_MIDDLE - 2.4, degrees(16)),
  },
  {
    user: createUser('mock-booth', 'ボックス席 2 の人'),
    getPosition: () => toFloor(BOOTHS[1].inner + 0.2, (BOOTHS[1].from + BOOTHS[1].to) / 2),
  },
  {
    user: createUser('mock-aisle', 'ボックス席の通路の人'),
    getPosition: () => toFloor(18.4, degrees(-31)),
  },
  { user: createUser('mock-walker', '出入りする人'), getPosition: walkThroughDoor },
  {
    user: createUser('mock-speaker', '壇上の人'),
    getPosition: () => toHallFloor(-3.6, 3.85),
  },
  { user: createUser('mock-audience', '客席の人'), getPosition: () => toHallFloor(-1.55, 9.2) },
]
const REMOTE_USERS = MOCK_USERS.map(({ user }) => user)
const LOCAL_USER = createUser('mock-me', '自分')

const getFloorY = ([x, z]: [number, number]) => (findPlace({ x, z }).onStage ? STAGE_FLOOR_Y : 0)

const createMovement = (getPosition: MockUser['getPosition'], seconds: number): PlayerMovement => {
  const [x, z] = getPosition(seconds)
  const [previousX, previousZ] = getPosition(seconds - 0.05)
  const horizontalSpeed = Math.hypot(x - previousX, z - previousZ) / 0.05
  return {
    position: { x, y: getFloorY([x, z]), z },
    direction: { x: 0, z: horizontalSpeed > 0 ? -1 : 0 },
    horizontalSpeed,
    verticalSpeed: 0,
    rotation: { yaw: 0, pitch: 0 },
    isGrounded: true,
    isJumping: false,
  }
}

const getSeconds = () => performance.now() / 1000

/** 本体の音量の上書きと同じ振る舞い（0〜1 に丸めて、相手の id ごとに持つ） */
const createVolumeOverrides = (): VoiceVolumeOverrideContextValue => {
  const overrides = new Map<string, number>()
  return {
    setOverride: (userId, volume) => {
      overrides.set(userId, Math.max(0, Math.min(1, volume)))
    },
    clearOverride: (userId) => {
      overrides.delete(userId)
    },
    clearAll: () => overrides.clear(),
    getOverrides: () => overrides,
  }
}

const MockAvatar = ({ user, getPosition }: MockUser) => {
  const groupRef = useRef<Group>(null)

  useFrame(() => {
    const [x, z] = getPosition(getSeconds())
    groupRef.current?.position.set(x, getFloorY([x, z]), z)
  })

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <capsuleGeometry args={[0.22, 1.06, 8, 20]} />
        <meshStandardMaterial color="#8d9aa8" />
      </mesh>
      <Suspense fallback={null}>
        <BillboardY position={[0, 1.72, 0]}>
          <Text fontSize={0.12} color="#ffffff" outlineWidth={0.01} outlineColor="#1d2024">
            {user.displayName}
          </Text>
        </BillboardY>
      </Suspense>
    </group>
  )
}

interface Props {
  children: ReactNode
}

/**
 * npm run dev では自分 1 人しかいないので、仮の参加者を立たせて部屋の判定を確かめる。
 * DevEnvironment の音量の上書きは何もしない実装なので、値を覚える実装に差し替える。
 * 声は鳴らない。実際の聞こえ方は XRift にアップロードして 2 人以上で確かめる
 */
export const MockParticipants = ({ children }: Props) => {
  const users = useUsers()
  const usersWithMocks = useMemo(
    () => ({
      ...users,
      localUser: LOCAL_USER,
      remoteUsers: REMOTE_USERS,
      getMovement: (userId: string) => {
        const mock = MOCK_USERS.find(({ user }) => user.id === userId)
        return mock ? createMovement(mock.getPosition, getSeconds()) : undefined
      },
    }),
    [users],
  )
  const volumeOverrides = useMemo(createVolumeOverrides, [])

  return (
    <UsersProvider implementation={usersWithMocks}>
      <VoiceVolumeOverrideProvider value={volumeOverrides}>
        {children}
        {MOCK_USERS.map((mock) => (
          <MockAvatar key={mock.user.id} {...mock} />
        ))}
      </VoiceVolumeOverrideProvider>
    </UsersProvider>
  )
}
