import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { Seat } from '@xrift/world-components'
import { useRef } from 'react'
import { BoxGeometry, CylinderGeometry, type Group, type MeshBasicMaterial, Vector3 } from 'three'
import { createArcBox, createCurvedPanel, createFlatArc } from '../../arcs'
import { createBatch } from '../../batch'
import { COLORS, OPENINGS, TOWER } from '../../constants'
import { mergeParts, type Part } from '../../geometry'
import { createLettering } from '../../lettering'
import { MATERIALS } from '../../materials'
import { at, degrees, turnTo } from '../../polar'
import { findPlace } from '../../rooms'
import { HALO_MAP, SHELF_GLOW_MAP, SURFACES } from '../../surfaces'
import { KEEP_SEPARATE } from '../StaticBatch'
import { XRiftLogo } from '../XRiftLogo'
import { BENCH, BENCH_BODY, BENCH_GREENS, BENCH_WOOD } from './bench'
import { LINTEL, LOGO_PANEL, SHELF, SHELF_BACK, SHELF_BASE, SHELF_ITEMS } from './shelf'

const { shelfFront, core, height } = TOWER
const eye = new Vector3()
const FULL = { from: -Math.PI, to: Math.PI } as const

/** 出口の向こうに見える物。右の出口からは部屋のドア、左と手前の出口からは窓 */
const DOORWAY_VIEW = [
  { from: -11.5, to: 11.5, bottom: 0, top: 0.55, color: '#9a958c' },
  { from: -11.5, to: 11.5, bottom: 2.26, top: 2.6, color: '#c9c5bd' },
  { from: -11.5, to: -9.6, bottom: 0.55, top: 2.26, color: '#8d9aa3' },
  { from: 9.6, to: 11.5, bottom: 0.55, top: 2.26, color: '#8d9aa3' },
  { from: -9.6, to: -2.4, bottom: 0.55, top: 2.26, color: '#b08f66' },
  { from: 2.4, to: 9.6, bottom: 0.55, top: 2.26, color: '#b08f66' },
  { from: -2.4, to: 2.4, bottom: 0.55, top: 2.26, color: '#2b2d31' },
] as const
const OPEN_VIEW = [
  { from: -11.5, to: 11.5, bottom: 0, top: 0.9, color: '#8f8a80' },
  { from: -11.5, to: 11.5, bottom: 0.9, top: 1.1, color: '#c2bbad' },
  { from: -11.5, to: 11.5, bottom: 1.1, top: 1.95, color: '#a9c2d6' },
  { from: -11.5, to: 11.5, bottom: 1.95, top: 2.6, color: '#8f7350' },
] as const
/**
 * 天井に映る、出口の向こうの景色。暗い板ごしにしか見えないので、色の面だけで見せる。
 * まわりは、棚のすき間から空が見えないようにする壁
 */
const MIRRORED_VIEW = mergeParts(
  [
    {
      geometry: createCurvedPanel({ radius: core, ...FULL, bottom: 0, top: height }),
      color: '#3a3b3e',
    },
    ...OPENINGS.angles.flatMap((center, index) =>
      (index === 1 ? DOORWAY_VIEW : OPEN_VIEW).map(({ from, to, color, ...range }) => ({
        geometry: createCurvedPanel({
          radius: core - 0.02,
          from: center + degrees(from),
          to: center + degrees(to),
          ...range,
        }),
        color,
      })),
    ),
  ],
  { isPlain: true },
)

/** ロゴの後ろの黒い板と、出口の上の、案内を貼る板 */
const PANELS = mergeParts(
  [
    {
      geometry: createArcBox({
        inner: shelfFront + 0.06,
        outer: shelfFront + 0.1,
        from: -LOGO_PANEL.halfArc,
        to: LOGO_PANEL.halfArc,
        bottom: LOGO_PANEL.bottom,
        top: LOGO_PANEL.top,
      }),
      color: '#1b1d20',
    },
  ],
  { isPlain: true },
)

const LOGO_GLOW = createCurvedPanel({
  radius: shelfFront + 0.055,
  from: -LOGO_PANEL.halfArc,
  to: LOGO_PANEL.halfArc,
  bottom: LOGO_PANEL.bottom,
  top: LOGO_PANEL.top,
})

/** 出口の上に貼る案内。角度は出口の並び（左・右・手前）とそろえる */
const DIRECTIONS = [
  { angle: OPENINGS.angles[0], items: ['04  Work', 'Booth', '01  Meeting'] },
  { angle: OPENINGS.angles[1], items: ['02  Meeting', '03  Stage'] },
  { angle: OPENINGS.angles[2], items: ['Lounge'] },
]
const DIRECTION_HEIGHT = 0.09
/** 板が弧に曲がっているので、文字は 1 つずつ、貼る所の角度に向ける */
/** 出口の幅に収まるよう、案内が多いほど詰める */
const getDirectionStep = (count: number) => degrees(count > 2 ? 7.6 : 9)
const DIRECTION_Y = (LINTEL.bottom + LINTEL.top) / 2 - DIRECTION_HEIGHT / 2
const DIRECTION_LETTERS = mergeParts(
  DIRECTIONS.flatMap(({ angle, items }) =>
    items.map((text, index): Part => {
      const direction = angle + (index - (items.length - 1) / 2) * getDirectionStep(items.length)
      return {
        geometry: createLettering(text, DIRECTION_HEIGHT, 'regular', 'center'),
        color: COLORS.frame,
        position: at(shelfFront - 0.02, direction, DIRECTION_Y),
        rotation: turnTo(direction),
      }
    }),
  ),
  { isPlain: true },
)

const GRID = { width: 0.024, thickness: 0.03, rings: [2.35, 4.7], spokes: 12 } as const
/** 天井と床の金物。円い部屋に合わせて、輪と放射状の線にする */
const GRID_BARS = mergeParts(
  [
    ...GRID.rings.map((radius) => ({
      geometry: createArcBox({
        inner: radius - GRID.width / 2,
        outer: radius + GRID.width / 2,
        ...FULL,
        bottom: height - GRID.thickness,
        top: height + 0.004,
      }),
      color: COLORS.brass,
    })),
    // 鏡のふち。棚と、映った棚との境目を引き締める
    {
      geometry: createArcBox({
        inner: shelfFront - 0.04,
        outer: shelfFront + 0.02,
        ...FULL,
        bottom: height - 0.09,
        top: height + 0.004,
      }),
      color: COLORS.brass,
    },
    // 天井の輪の真下の床にも、同じ金物を埋め込む
    ...GRID.rings.map((radius) => ({
      geometry: createFlatArc({
        inner: radius - GRID.width / 2,
        outer: radius + GRID.width / 2,
        ...FULL,
        y: 0.003,
      }),
      color: COLORS.brass,
    })),
    ...Array.from({ length: GRID.spokes }, (_, index) => {
      const angle = degrees((index * 360) / GRID.spokes)
      const [first] = GRID.rings
      return {
        geometry: new BoxGeometry(GRID.width, GRID.thickness, shelfFront - first),
        color: COLORS.brass,
        position: at((shelfFront + first) / 2, angle, height - GRID.thickness / 2 + 0.004),
        rotation: turnTo(angle),
      }
    }),
  ],
  { isPlain: true },
)
const DOWNLIGHTS = mergeParts(
  Array.from({ length: 12 }, (_, index) => ({
    geometry: new CylinderGeometry(0.05, 0.05, 0.01, 20),
    color: COLORS.warmLight,
    position: at(4.6, degrees(index * 30 + 15), height - 0.006),
  })),
  { isPlain: true },
)
const CEILING_DISC = createFlatArc({
  inner: 0,
  outer: shelfFront + 0.02,
  ...FULL,
  y: height,
  isFacingDown: true,
})
const MIRRORED_FLOOR = createFlatArc({
  inner: 0,
  outer: core,
  ...FULL,
  y: 0,
  tileSize: SURFACES.tile.tileSize,
})

const SEAT_COUNT = 10
const SEAT_DISTANCE = 1.36
/** 外を向いて座るので、前へ降りる */
const EXIT_OFFSET = { forward: 0.75 }
/** 布の模様は 30cm ほどを 1 周とする */
const CUSHIONS = ['#b8b2a4', '#54585d'].map((color) =>
  mergeParts([
    {
      geometry: new CylinderGeometry(0.2, 0.2, 0.03, 28),
      color,
      position: [0, -0.015, 0],
      uvScale: [1.35, 1.35],
    },
  ]),
)

/** 棚とベンチ。天井に映った姿でも同じ形を使うので、StaticBatch には入れず、ここでまとめておく */
const FITTINGS = [
  { material: MATERIALS.wood, parts: [{ geometry: SHELF }, { geometry: BENCH_WOOD }] },
  {
    material: MATERIALS.leaf,
    parts: [
      { geometry: BENCH_BODY, castsShadow: true },
      { geometry: BENCH_GREENS, castsShadow: true },
      { geometry: SHELF_ITEMS },
      { geometry: PANELS },
    ],
  },
].map(({ material, parts }) => ({ material, ...createBatch(parts, material) }))

const Fittings = ({ castShadow }: { castShadow: boolean }) => (
  <group userData={KEEP_SEPARATE}>
    {FITTINGS.map(({ geometry, material, shadowCount }) => (
      <mesh
        key={geometry.uuid}
        geometry={geometry}
        material={material}
        castShadow={castShadow && shadowCount > 0}
        userData={{ shadowCount }}
      />
    ))}
    <mesh geometry={SHELF_BACK}>
      <meshBasicMaterial vertexColors map={SHELF_GLOW_MAP} />
    </mesh>
  </group>
)

/**
 * 鏡に見せる天井。本物の鏡は部屋をもう一度描くので重い。代わりに、上下を逆にした棚とベンチを
 * 天井の上に置き、暗く透ける板ごしに見せる（人は映らない）。
 * ほかの部屋からはほとんど見えないので、その間は写しを描かず、板を不透明にする
 */
const MirrorCeiling = () => {
  const reflection = useRef<Group>(null)
  const pane = useRef<MeshBasicMaterial>(null)

  useFrame(({ camera }) => {
    if (!reflection.current || !pane.current) return
    camera.getWorldPosition(eye)
    const isVisible = findPlace(eye).area === null
    reflection.current.visible = isVisible
    pane.current.opacity = isVisible ? 0.5 : 1
  })

  return (
    <>
      <group ref={reflection} position={[0, height * 2, 0]} scale={[1, -1, 1]}>
        <Fittings castShadow={false} />
        <mesh geometry={MIRRORED_FLOOR} material={MATERIALS.mirroredFloor} />
        <mesh geometry={MIRRORED_VIEW} material={MATERIALS.mirroredView} />
      </group>
      <mesh geometry={CEILING_DISC}>
        <meshBasicMaterial
          ref={pane}
          color="#17191c"
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </mesh>
    </>
  )
}

/** 建物の真ん中の、円い受付。天井まで続く棚がまわりを囲む */
export const Rotunda = () => (
  <>
    <Fittings castShadow />
    <mesh geometry={SHELF_BASE} material={MATERIALS.painted} />
    <MirrorCeiling />
    <mesh geometry={GRID_BARS} material={MATERIALS.metal} />
    <mesh geometry={DOWNLIGHTS} material={MATERIALS.light} />

    {/* ロゴ。まわりを後ろからほのかに照らす */}
    <mesh geometry={LOGO_GLOW}>
      <meshBasicMaterial
        color="#ffffff"
        alphaMap={HALO_MAP}
        transparent
        opacity={0.2}
        depthWrite={false}
      />
    </mesh>
    <XRiftLogo type="full" color="white" position={at(shelfFront - 0.02, 0, 1.76)} height={0.66} />

    <mesh geometry={DIRECTION_LETTERS} material={MATERIALS.sign} />

    <RigidBody type="fixed" colliders={false}>
      <CylinderCollider
        position={[0, BENCH.height / 2, 0]}
        args={[BENCH.height / 2, BENCH.radius]}
        friction={0}
        restitution={0}
      />
    </RigidBody>
    {Array.from({ length: SEAT_COUNT }, (_, index) => {
      const angle = ((index + 0.5) / SEAT_COUNT) * Math.PI * 2
      return (
        <Seat
          key={angle}
          id={`lobby-bench-${index}`}
          position={at(SEAT_DISTANCE, angle, BENCH.height + 0.03)}
          rotation={turnTo(angle)}
          exitOffset={EXIT_OFFSET}
        >
          <mesh geometry={CUSHIONS[index % 2]} material={MATERIALS.fabric} />
        </Seat>
      )
    })}
  </>
)
