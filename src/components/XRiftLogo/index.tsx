import { MATERIALS } from '../../materials'
import { getLogo, type LogoColor, type LogoType } from './geometry'

interface Props {
  type: LogoType
  /** 壁に付く面の真ん中 */
  position: [number, number, number]
  height: number
  color?: LogoColor
}

/**
 * 壁に付ける、立体の XRift のロゴ。
 * 正面は光の当たり方で色が変わらないようにし、側面だけに陰を付ける
 */
export const XRiftLogo = ({ type, position, height, color = 'purple' }: Props) => {
  const { face, side } = getLogo(type, color)

  return (
    <group position={position} scale={height}>
      <mesh geometry={face} material={MATERIALS.light} />
      <mesh geometry={side} material={MATERIALS.painted} />
    </group>
  )
}
