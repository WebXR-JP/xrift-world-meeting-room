import { ScreenShareDisplay, useXRift } from '@xrift/world-components'
import { Suspense } from 'react'
import { SCREEN } from '../../constants'
import { ScreenFrame } from '../ScreenFrame'

/** 壇の後ろのスクリーン。だれも画面を共有していない間は、public/stage-screen.jpg を出す */
export const StageScreen = () => {
  const { baseUrl } = useXRift()

  return (
    <>
      <ScreenFrame />
      <Suspense fallback={null}>
        <ScreenShareDisplay
          id="stage-screen"
          position={[0, SCREEN.y, SCREEN.wallGap]}
          width={SCREEN.width}
          placeholderImageUrl={`${baseUrl}stage-screen.jpg`}
        />
      </Suspense>
    </>
  )
}
