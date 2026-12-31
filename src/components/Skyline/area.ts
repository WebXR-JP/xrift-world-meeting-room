export interface Area {
  x: number
  z: number
  width: number
  depth: number
  yaw: number
}

/** 区画の中の位置を、街の上の位置にする */
export const placeIn = (
  { x, z, yaw }: Omit<Area, 'width' | 'depth'>,
  across: number,
  along: number,
) => ({
  x: x + Math.cos(yaw) * across + Math.sin(yaw) * along,
  z: z - Math.sin(yaw) * across + Math.cos(yaw) * along,
})

export const getCorners = (area: Area, grow = 0) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([side, front]) =>
    placeIn(area, side * (area.width / 2 + grow), front * (area.depth / 2 + grow)),
  )
