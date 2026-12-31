import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { type Group, type Material, Mesh, type Object3D } from 'three'
import { createBatch } from '../../batch'
import { MATERIALS } from '../../materials'

/** これを userData に付けた物は、中身ごとまとめない。動く物と、見た目が変わる物に付ける */
export const KEEP_SEPARATE = { isSeparate: true } as const

type Materials = ReadonlySet<Material>

const SHARED: Materials = new Set(Object.values(MATERIALS))
/** 形の細かい家具に使う素材。視界に入らない分を描かずに済むよう、部屋ごとにまとめる */
const FURNITURE: Materials = new Set([
  MATERIALS.painted,
  MATERIALS.wood,
  MATERIALS.fabric,
  MATERIALS.leaf,
])

/** 対象の素材の物を、素材ごとに分けて集める */
const collect = (object: Object3D, materials: Materials, groups = new Map<Material, Mesh[]>()) => {
  // 見えない物は、内側の StaticBatch がもうまとめたか、狙うためだけの形
  if (object.userData.isSeparate || !object.visible) return groups
  if (object instanceof Mesh && materials.has(object.material)) {
    groups.set(object.material, [...(groups.get(object.material) ?? []), object])
  }
  for (const child of object.children) collect(child, materials, groups)
  return groups
}

interface Props {
  /** 部屋の家具だけをまとめる。残りの小さい物は、外側の StaticBatch が建物全体でまとめる */
  isRoom?: boolean
  children: ReactNode
}

/**
 * 中の動かない物を、素材ごとに 1 つにまとめて描く。椅子が何十脚あっても、描くのは 1 回で済む。
 * もとの物は見えなくするだけで残すので、席を狙ったり、机の上に物を置いたりはそのままできる。
 * 家具は部屋ごと（isRoom）に、案内・照明・小物の陰のような小さい物は、建物全体でまとめる。
 * RigidBody に形から当たり判定を作らせる所には、includeInvisible を付ける
 */
export const StaticBatch = ({ isRoom = false, children }: Props) => {
  const rootRef = useRef<Group>(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.updateWorldMatrix(true, true)
    const toRoot = root.matrixWorld.clone().invert()
    // 1 つしかない物は、まとめても減らない
    const groups = [...collect(root, isRoom ? FURNITURE : SHARED)].filter(
      ([, sources]) => sources.length > 1,
    )

    const batches = groups.map(([material, sources]) => {
      const { geometry, shadowCount } = createBatch(
        sources.map((source) => ({
          geometry: source.geometry,
          matrix: toRoot.clone().multiply(source.matrixWorld),
          castsShadow: source.castShadow,
        })),
        material,
      )
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = shadowCount > 0
      mesh.userData = { ...KEEP_SEPARATE, shadowCount }
      for (const source of sources) source.visible = false
      return mesh
    })
    if (batches.length) root.add(...batches)

    return () => {
      for (const batch of batches) {
        batch.removeFromParent()
        batch.geometry.dispose()
      }
      for (const [, sources] of groups) for (const source of sources) source.visible = true
    }
  }, [isRoom])

  return <group ref={rootRef}>{children}</group>
}
