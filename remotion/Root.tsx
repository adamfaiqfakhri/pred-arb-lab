import { Composition } from 'remotion'
import { DURATION_SECONDS, Launch } from './Launch'

export const Root = () => (
  <Composition id="PredArbLaunch" component={Launch} width={1920} height={1080} fps={30} durationInFrames={DURATION_SECONDS * 30} />
)
