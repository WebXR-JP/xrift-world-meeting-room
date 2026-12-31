import { COLORS } from '../../../../constants'
import { type BoxItem, createBoxes } from '../../../../geometry'
import { MATERIALS } from '../../../../materials'

const WIDTH = 3.5
const HEIGHT = 1.5
const FRAME = 0.03
const NOTE = 0.17
const NOTE_COLORS = ['#e8cf7a', '#e9a98d', '#c9d6c4', '#b9c6d8']

/** 列ごとの付箋の数。左から、これから・進行中・確認中・済み */
const COLUMNS = [6, 3, 2, 5]
const COLUMN_WIDTH = WIDTH / COLUMNS.length
const NOTES_PER_ROW = 3

const createNotes = (count: number, column: number): BoxItem[] =>
  Array.from({ length: count }, (_, index) => ({
    position: [
      -WIDTH / 2 + column * COLUMN_WIDTH + 0.15 + (index % NOTES_PER_ROW) * 0.2,
      HEIGHT / 2 - 0.36 - Math.floor(index / NOTES_PER_ROW) * 0.23 - ((index * 7) % 3) * 0.008,
      0.024,
    ],
    size: [NOTE, NOTE, 0.004],
    color: NOTE_COLORS[(index * 3 + column) % NOTE_COLORS.length],
  }))

const BOARD = createBoxes([
  { position: [0, 0, 0], size: [WIDTH + FRAME * 2, HEIGHT + FRAME * 2, 0.03], color: COLORS.frame },
  { position: [0, 0, 0.01], size: [WIDTH, HEIGHT, 0.024], color: '#ffffff' },
  // 列の見出しと、列の間の線
  ...COLUMNS.map(
    (_, column): BoxItem => ({
      position: [(column + 0.5) * COLUMN_WIDTH - WIDTH / 2, HEIGHT / 2 - 0.15, 0.023],
      size: [0.36, 0.05, 0.002],
      color: '#6d747d',
    }),
  ),
  ...COLUMNS.slice(1).map(
    (_, index): BoxItem => ({
      position: [(index + 1) * COLUMN_WIDTH - WIDTH / 2, 0, 0.023],
      size: [0.008, HEIGHT - 0.12, 0.002],
      color: '#c3c8cc',
    }),
  ),
  ...COLUMNS.flatMap(createNotes),
])

interface Props {
  position: [number, number, number]
}

/** 付箋を貼ったホワイトボード */
export const TaskBoard = ({ position }: Props) => (
  <mesh geometry={BOARD} material={MATERIALS.painted} position={position} />
)
