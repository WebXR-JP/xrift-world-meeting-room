import { ScreenShareDisplay, useXRift } from '@xrift/world-components'
import { Suspense } from 'react'
import { STAGE_ROOM } from '../../../../rooms'
import { SCREEN } from '../../constants'
import { ScreenFrame } from '../ScreenFrame'

/**
 * 壇の後ろのスクリーン。共有した画面が映るのも、操作できるのも、この部屋にいる人だけ。
 * だれも共有していない間と、部屋の外から見たときは、public/stage-screen.jpg を出す
 */
export const StageScreen = () => {
  const { baseUrl } = useXRift()

  return (
    <>
      <ScreenFrame />
      <Suspense fallback={null}>
        <ScreenShareDisplay
          id="stage-screen"
          roomZoneId={STAGE_ROOM.id}
          position={[0, SCREEN.y, SCREEN.wallGap]}
          width={SCREEN.width}
          placeholderImageUrl={`${baseUrl}stage-screen.jpg`}
        />
      </Suspense>
    </>
  )
}
