import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  staticFile,
} from 'remotion';
import { Audio } from '@remotion/media';
import { fontFaces } from './fonts';

export type Variant = 'feed' | 'story' | 'wide';

export interface VideoCardProps {
  variant: Variant;
  tab: string;          // e.g. "Workout"
  chipLabel: string;    // short uppercase label
  accent: string;       // "r,g,b"
  name: string;         // e.g. "Hatha Yoga"
  links: string[];      // display domains
  textItems?: string[]; // non-URL mentions (e.g. "Skate Park")
  voice?: string;       // narration file name inside public/voice/
  voiceDurationInFrames?: number; // timing sidecar for the voice
}

const NAVY_TOP = '#192033';
const NAVY_BOTTOM = '#111A2B';

interface VariantSpec {
  margin: number; titleSize: number; chipSize: number; chipPadX: number;
  metaSize: number; listFont: number; maxPlaces: number;
  footerHeight: number; footerFont: number; subFont: number;
  titleLine: number; hairline: number; progress: number;
}

const VARIANT_SPECS: Record<Variant, VariantSpec> = {
  feed: {
    margin: 76, titleSize: 100, chipSize: 26, chipPadX: 26,
    metaSize: 46, listFont: 36, maxPlaces: 4,
    footerHeight: 112, footerFont: 28, subFont: 22,
    titleLine: 1.14, hairline: 7, progress: 9,
  },
  story: {
    margin: 88, titleSize: 112, chipSize: 32, chipPadX: 30,
    metaSize: 50, listFont: 40, maxPlaces: 9,
    footerHeight: 138, footerFont: 34, subFont: 26,
    titleLine: 1.12, hairline: 8, progress: 10,
  },
  wide: {
    margin: 64, titleSize: 64, chipSize: 22, chipPadX: 20,
    metaSize: 38, listFont: 31, maxPlaces: 3,
    footerHeight: 84, footerFont: 25, subFont: 20,
    titleLine: 1.1, hairline: 6, progress: 7,
  },
};

function FadeRise({ children, delay, fromY = 34 }: {
  children: React.ReactNode; delay: number; fromY?: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { mass: 0.9, damping: 16, stiffness: 120, overshootClamping: true },
  });
  return (
    <div style={{
      opacity: interpolate(progress, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
      transform: `translateY(${interpolate(progress, [0, 1], [fromY, 0])}px)`,
    }}>
      {children}
    </div>
  );
}

export const VideoCard: React.FC<VideoCardProps> = ({
  variant, tab, chipLabel, accent, name, links, textItems,
  voice, voiceDurationInFrames,
}) => {
  const spec = VARIANT_SPECS[variant];
  const isStory = variant === 'story';
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();

  const accentSoft = `rgba(${accent}, 0.34)`;
  const accentMid = `rgba(${accent}, 0.92)`;
  const accentDot = `rgba(${accent}, 0.14)`;

  const words = name.split(' ');

  const wordProgress = words.map((_, i) => spring({
    frame: Math.max(0, frame - 14 - i * 7),
    fps,
    config: { mass: 0.85, damping: 14, stiffness: 130, overshootClamping: true },
  }));

  const divider = spring({
    frame: Math.max(0, frame - 26), fps,
    config: { mass: 0.8, damping: 26, stiffness: 90, overshootClamping: true },
  });

  const countProgress = interpolate(frame, [38, 62], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const counted = Math.round(countProgress * links.length);

  const footerOpacity = interpolate(frame, [66, 82], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const glowPulse = 0.82 + 0.18 * Math.sin((frame / durationInFrames) * Math.PI * 2 + Math.PI);

  // music: fade in, duck under the voice, fade out at the end
  const voiceFrames = voiceDurationInFrames ?? 0;
  const musicVolume = (() => {
    const base = 0.14;
    let v = frame <= 16 ? base * (frame / 16) : base;
    if (voiceFrames > 0) {
      if (frame < voiceFrames) {
        v = Math.min(v, 0.06);
      } else {
        v = Math.min(v, 0.06 + (base - 0.06) * interpolate(frame, [voiceFrames, voiceFrames + 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
      }
    }
    const fadeOutStart = durationInFrames - 22;
    if (frame > fadeOutStart) {
      v = Math.min(v, interpolate(frame, [fadeOutStart, durationInFrames], [base, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
    }
    return v;
  })();

  const textItemsList = textItems ?? [];
  const showTextItems = textItemsList.length > 0;
  const shownLinks = links.slice(0, spec.maxPlaces);
  const hasMore = links.length > spec.maxPlaces;

  return (
    <div style={{
      width, height,
      position: 'relative',
      overflow: 'hidden',
      background: `linear-gradient(180deg, ${NAVY_TOP} 0%, ${NAVY_BOTTOM} 100%)`,
      fontFamily: "'Inter', sans-serif",
      color: '#FFFFFF',
    }}>
      <style dangerouslySetInnerHTML={{ __html: fontFaces }} />
      {/* ambient glow */}
      <div style={{
        position: 'absolute', top: -height * 0.32, left: -width * 0.25,
        width: width * 1.3, height: height * 1.05,
        background: `radial-gradient(circle at 42% 42%, ${accentSoft} 0%, rgba(0,0,0,0) 58%)`,
        opacity: glowPulse,
      }} />
      {/* dot texture */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `radial-gradient(circle at 2px 2px, ${accentDot} 2.4px, transparent 2.6px)`,
        backgroundSize: isStory ? '88px 88px' : '80px 80px',
      }} />
      {/* top accent bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: isStory ? 16 : 10, background: accentMid }} />

      {/* kicker chip (absolute, top-left) */}
      <div style={{ position: 'absolute', top: isStory ? 92 : 44, left: spec.margin }}>
        <FadeRise delay={8} fromY={18}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 12,
            background: accentMid,
            color: '#101825',
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            fontSize: spec.chipSize,
            letterSpacing: 3,
            padding: `${Math.round(spec.chipSize * 0.62)}px ${spec.chipPadX}px`,
            borderRadius: 999,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}>
            {chipLabel}
          </div>
        </FadeRise>
      </div>

      {/* body */}
      <div style={{
        position: 'absolute',
        left: spec.margin, right: spec.margin,
        top: isStory ? 192 : 150,
        bottom: spec.footerHeight,
        display: 'flex', flexDirection: variant === 'wide' ? 'row' : 'column',
        alignItems: 'flex-start',
        justifyContent: isStory ? 'center' : 'flex-start',
        gap: variant === 'wide' ? 60 : 0,
      }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: isStory ? 'center' : 'flex-start', minWidth: 0 }}>
        {/* headline */}
        <div style={{
          marginTop: isStory ? 6 : variant === 'wide' ? 32 : 40,
          display: 'flex', flexWrap: 'wrap',
          lineHeight: spec.titleLine,
        }}>
          {words.map((word, i) => {
            const p = wordProgress[i];
            return (
              <span key={i} style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 700,
                fontSize: spec.titleSize,
                letterSpacing: -2,
                lineHeight: spec.titleLine,
                color: '#FFFFFF',
                marginRight: i === words.length - 1 ? 0 : '0.28em',
                opacity: interpolate(p, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                transform: `translateY(${interpolate(p, [0, 1], [spec.titleSize * 0.55, 0])}px)`,
                transformOrigin: 'bottom left',
              }}>
                {word}
              </span>
            );
          })}
        </div>

        {/* divider */}
        <div style={{
          marginTop: isStory ? 56 : variant === 'feed' ? 44 : 20,
          height: spec.hairline,
          width: `${interpolate(divider, [0, 1], [0, variant === 'wide' ? 56 : 78])}%`,
          background: accentMid,
          borderRadius: 3,
        }} />

        {/* meta */}
        <FadeRise delay={36} fromY={20}>
          <div style={{ marginTop: isStory ? 42 : variant === 'wide' ? 14 : 24, display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <div style={{
              fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
              fontSize: spec.metaSize, color: accentMid, letterSpacing: -1,
            }}>
              {counted}
            </div>
            <div style={{
              fontFamily: "'Inter', sans-serif", fontWeight: 600,
              fontSize: spec.metaSize * 0.62, color: '#FFFFFF', letterSpacing: 1.5,
            }}>
              local {links.length === 1 ? 'spot' : 'spots'}
            </div>
          </div>
        </FadeRise>

        {/* list */}
        <div style={{ marginTop: isStory ? 46 : variant === 'wide' ? 14 : 34, display: 'flex', flexDirection: 'column' }}>
          {shownLinks.map((url, i) => {
            const baseDelay = 44 + i * 8;
            return (
              <FadeRise key={url + i} delay={baseDelay} fromY={26}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: isStory ? 76 : variant === 'wide' ? 14 : 36 }}>
                  <div style={{
                    width: spec.listFont * 1.25, height: spec.listFont * 1.25, borderRadius: 999,
                    background: accentMid, color: '#101825', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: "'Inter', sans-serif", fontWeight: 800, fontSize: spec.listFont * 0.7,
                  }}>
                    {i + 1}
                  </div>
                  <div style={{
                    fontFamily: "'Inter', sans-serif", fontWeight: 500,
                    fontSize: spec.listFont, color: '#E9F0F7', letterSpacing: 0.2,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {url}
                  </div>
                </div>
              </FadeRise>
            );
          })}
          {hasMore && (
            <FadeRise delay={44 + shownLinks.length * 8} fromY={18}>
              <div style={{
                paddingLeft: spec.listFont * 1.25 + 20,
                marginTop: isStory ? -26 : variant === 'wide' ? -10 : -6,
                color: '#9FB0C6', fontFamily: "'Inter', sans-serif", fontWeight: 500,
                fontSize: spec.listFont * 0.78,
              }}>
                +{links.length - spec.maxPlaces} more spot{links.length - spec.maxPlaces === 1 ? '' : 's'} in the full list
              </div>
            </FadeRise>
          )}
        </div>

        {/* also-near note */}
        {showTextItems && (
          <FadeRise delay={44 + shownLinks.length * 8 + 10} fromY={16}>
            <div style={{
              marginTop: isStory ? 14 : variant === 'wide' ? 4 : 6,
              color: '#C9D6E4', fontFamily: "'Inter', sans-serif", fontWeight: 500,
              fontSize: spec.listFont * 0.78, lineHeight: 1.5,
            }}>
              Also near: {textItemsList.join('  ·  ')}
            </div>
          </FadeRise>
        )}
        </div>
        {/* right decoration (wide only) */}
        {variant === 'wide' && (
          <div style={{
            flexShrink: 0, width: 260, position: 'relative',
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
          }}>
            <div style={{
              fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
              fontSize: 190, lineHeight: 0.9, letterSpacing: -6,
              color: 'transparent',
              background: `linear-gradient(180deg, rgba(${accent}, 0.95), rgba(${accent}, 0.25))`,
              WebkitBackgroundClip: 'text', backgroundClip: 'text',
              opacity: 0.92,
              userSelect: 'none',
            }}>
              {String(links.length).padStart(2, '0')}
            </div>
            <div style={{
              marginTop: 14, fontFamily: "'Inter', sans-serif", fontWeight: 500,
              fontSize: 22, color: '#C9D6E4', letterSpacing: 2, textTransform: 'uppercase',
            }}>
              spots
            </div>
            <div style={{
              marginTop: 34, width: 120, height: 8, borderRadius: 4,
              background: `linear-gradient(90deg, rgba(${accent}, 0.95), rgba(${accent}, 0.15))`,
            }} />
          </div>
        )}
      </div>

      {/* footer */}
      <div style={{
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        height: spec.footerHeight,
        background: '#0B111D',
        borderTop: `1px solid rgba(255,255,255,0.09)`,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: `0 ${spec.margin}px`,
        opacity: footerOpacity,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, whiteSpace: 'nowrap', overflow: 'hidden' }}>
          <div style={{ width: 14, height: 14, borderRadius: 999, background: accentMid, boxShadow: `0 0 18px ${accentMid}`, flexShrink: 0 }} />
          <div style={{
            fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
            fontSize: spec.footerFont, letterSpacing: 0.5, color: '#FFFFFF', flexShrink: 0,
          }}>
            Classes & More
          </div>
          <div style={{ color: '#7E8DA6', fontSize: spec.footerFont, lineHeight: 1, flexShrink: 0 }}>·</div>
          <div style={{
            fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: spec.footerFont, color: '#C0CCE0',
            overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            Snohomish County · North Sound
          </div>
        </div>
        <div style={{ marginTop: 8, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: spec.subFont, color: '#8A9AB3', letterSpacing: 0.6 }}>
          Link in bio  •  #ClassesAndMore
        </div>
      </div>

      {/* progress bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, height: spec.progress,
        width: `${(frame / (durationInFrames - 1)) * 100}%`,
        background: `linear-gradient(90deg, ${accentMid}, rgba(255,255,255,0.85))`,
      }} />

      {/* audio: music bed + announcement voiceover */}
      <Audio src={staticFile('audio/background-music.mp3')} loop volume={musicVolume} />
      {voice ? (
        <Audio
          src={staticFile(`voice/${voice}`)}
          volume={interpolate(frame, [0, 12], [0, 0.92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
        />
      ) : null}
    </div>
  );
};
