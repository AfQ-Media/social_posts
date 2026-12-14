import React from 'react';
import { Composition } from 'remotion';
import './index.css';
import { VideoCard } from './VideoCard';
import { SHOWCASE } from './showcase';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="feed-video"
        component={VideoCard as unknown as React.FC<Record<string, unknown>>}
        width={1080}
        height={1080}
        fps={30}
        durationInFrames={240}
        defaultProps={{ ...SHOWCASE[0], variant: 'feed' } as unknown as Record<string, unknown>}
      />
      <Composition
        id="story-video"
        component={VideoCard as unknown as React.FC<Record<string, unknown>>}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={270}
        defaultProps={{ ...SHOWCASE[0], variant: 'story' } as unknown as Record<string, unknown>}
      />
      <Composition
        id="wide-video"
        component={VideoCard as unknown as React.FC<Record<string, unknown>>}
        width={1200}
        height={630}
        fps={30}
        durationInFrames={240}
        defaultProps={{ ...SHOWCASE[0], variant: 'wide' } as unknown as Record<string, unknown>}
      />
    </>
  );
};

export default RemotionRoot;
