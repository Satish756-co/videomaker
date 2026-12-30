import React from 'react';
import {Composition} from 'remotion';
import {Story, StoryProps, FPS} from './Story';
import {FaceOff, FaceOffProps, INTRO} from './cartoon/FaceOff';

const demo: StoryProps = {
  name: 'demo',
  title: 'Demo',
  format: 'reel',
  totalSeconds: 3,
  scenes: [],
};
const faceOff: FaceOffProps = {name: '', audios: [], words: [], duration: 8};

export const Root: React.FC = () => (
  <>
    <Composition
      id="Story"
      component={Story}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={90}
      defaultProps={demo}
      calculateMetadata={({props}) => ({
        durationInFrames: Math.max(30, Math.round(props.totalSeconds * FPS)),
        width: props.format === 'wide' ? 1920 : 1080,
        height: props.format === 'wide' ? 1080 : 1920,
      })}
    />
    <Composition
      id="FaceOff"
      component={FaceOff}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={faceOff}
      calculateMetadata={({props}) => ({durationInFrames: Math.round((INTRO + props.duration + 0.4) * FPS)})}
    />
  </>
);
