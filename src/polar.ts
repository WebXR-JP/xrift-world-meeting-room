/**
 * 円いフロアの置き方。角度は上から見た時計回りで、0 が奥（-z）、90 度が右（+x）。
 * 角度はすべてラジアンで持つ
 */
export const degrees = (value: number) => (value * Math.PI) / 180

type Vector = [number, number, number]

/** 真ん中からの距離と角度を、床の上の位置にする */
export const at = (radius: number, angle: number, y = 0): Vector => [
  Math.sin(angle) * radius,
  y,
  -Math.cos(angle) * radius,
]

export const toPolar = ({ x, z }: { x: number; z: number }) => ({
  radius: Math.hypot(x, z),
  angle: Math.atan2(x, -z),
})

/**
 * その角度の方へ向ける y 軸の回転。これを掛けた中では、-z が外（窓）、+z が真ん中、+x が時計回りになる
 */
export const turnTo = (angle: number): Vector => [0, -angle, 0]

/** そこに座った人・立った人を、相手の方へ向ける y 軸の回転。0 で奥（-z）を向く */
export const lookFrom = (
  [x, , z]: Vector | readonly number[],
  [targetX, , targetZ]: Vector | readonly number[],
) => Math.atan2(x - targetX, z - targetZ)
