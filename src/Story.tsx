import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  Video,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/NotoSansTelugu';

const {fontFamily} = loadFont();
export const FPS = 30;
const XFADE = 12; // frames of cross-fade between scenes

export type Word = {t: string; s: number; e: number; c?: string; n?: string}; // c/n = speaker color/name
export type Card = {heading: string; lines?: string[]};
export type Scene = {
  text: string;
  image?: string;
  video?: string; // short AI clip, loops under the narration
  card?: Card; // animated text card (recap / chapter title) instead of a picture
  audio?: string;
  audios?: {src: string; at: number}[]; // one clip per dialogue line, "at" seconds into the scene
  duration: number; // seconds
  words: Word[];
  motion?: 'in' | 'out' | 'left' | 'right' | 'up';
};
export type StoryProps = {
  name: string;
  title: string;
  subtitle?: string;
  format: 'reel' | 'wide';
  totalSeconds: number;
  scenes: Scene[];
  music?: string;
  endCard?: string;
  accent?: string;
  bg?: [string, string];
  showTitle?: boolean; // false for later chunks of a long episode
};

const MOTIONS: Scene['motion'][] = ['in', 'left', 'out', 'right', 'up'];

// ---------- background image with Ken Burns ----------
const Picture: React.FC<{scene: Scene; index: number; frames: number; sceneKey: string; bg: [string, string]}> = ({
  scene,
  index,
  frames,
  sceneKey,
  bg,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, frames], [0, 1], {extrapolateRight: 'clamp'});
  const motion = scene.motion ?? MOTIONS[index % MOTIONS.length];
  let scale = 1.1, x = 0, y = 0;
  if (motion === 'in') scale = 1.08 + p * 0.16;
  if (motion === 'out') scale = 1.26 - p * 0.16;
  if (motion === 'left') { scale = 1.2; x = 40 - p * 80; }
  if (motion === 'right') { scale = 1.2; x = -40 + p * 80; }
  if (motion === 'up') { scale = 1.2; y = 40 - p * 80; }
  return (
    <AbsoluteFill style={{background: `linear-gradient(160deg, ${bg[0]}, ${bg[1]})`}}>
      {scene.video ? (
        <AbsoluteFill style={{transform: `scale(${1.04 + p * 0.06})`}}>
          <Video src={staticFile(`${sceneKey}/${scene.video}`)} muted loop style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </AbsoluteFill>
      ) : scene.image ? (
        <AbsoluteFill style={{transform: `translate(${x}px, ${y}px) scale(${scale})`}}>
          <Img src={staticFile(`${sceneKey}/${scene.image}`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- animated text card (chapter title / recap) ----------
const CardScene: React.FC<{card: Card; accent: string; bg: [string, string]}> = ({card, accent, bg}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const head = spring({frame, fps, config: {damping: 13}});
  return (
    <AbsoluteFill style={{background: `linear-gradient(${150 + Math.sin(frame / 80) * 20}deg, ${bg[0]}, ${bg[1]})`}}>
      {new Array(7).fill(0).map((_, i) => {
        const size = 220 + random(`o${i}`) * 380;
        const cx = random(`ox${i}`) * width + Math.sin(frame / (40 + i * 9) + i) * 90;
        const cy = random(`oy${i}`) * height + Math.cos(frame / (50 + i * 7) + i) * 90;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: cx - size / 2,
              top: cy - size / 2,
              width: size,
              height: size,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${accent}38, transparent 70%)`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', padding: '0 7%'}}>
        <div
          style={{
            fontFamily,
            fontWeight: 900,
            fontSize: 92,
            color: '#fff',
            textAlign: 'center',
            textShadow: '0 6px 24px #0008',
            transform: `translateY(${(1 - head) * 80}px) scale(${0.8 + 0.2 * head})`,
            opacity: head,
          }}
        >
          {card.heading}
        </div>
        <div
          style={{
            width: 420 * head,
            height: 8,
            borderRadius: 4,
            background: accent,
            margin: '26px 0 34px',
            boxShadow: `0 0 24px ${accent}`,
          }}
        />
        {(card.lines ?? []).map((line, i) => {
          const s = spring({frame: frame - 22 - i * 20, fps, config: {damping: 14}});
          return (
            <div
              key={i}
              style={{
                fontFamily,
                fontWeight: 700,
                fontSize: 54,
                color: '#fff',
                margin: '12px 0',
                padding: '12px 34px',
                borderRadius: 24,
                background: 'rgba(255,255,255,0.12)',
                borderLeft: `8px solid ${accent}`,
                transform: `translateX(${(1 - s) * -400}px)`,
                opacity: s,
                maxWidth: '100%',
              }}
            >
              {line}
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- magical floating sparkles ----------
const Sparkles: React.FC<{accent: string}> = ({accent}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {new Array(26).fill(0).map((_, i) => {
        const x = random(`x${i}`) * width;
        const speed = 0.4 + random(`s${i}`) * 0.9;
        const size = 4 + random(`z${i}`) * 10;
        const y = height - ((frame * speed * 2 + random(`y${i}`) * height) % (height + 40));
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(frame / (10 + random(`t${i}`) * 20) + i));
        const sway = Math.sin(frame / 25 + i) * 25;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x + sway,
              top: y,
              width: size,
              height: size,
              borderRadius: '50%',
              background: accent,
              opacity: tw * 0.75,
              boxShadow: `0 0 ${size * 2.5}px ${size}px ${accent}66`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- title card (first scene) ----------
const TitleCard: React.FC<{title: string; subtitle?: string; accent: string}> = ({title, subtitle, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const inn = spring({frame, fps, config: {damping: 14}});
  const out = interpolate(frame, [70, 90], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: '9%', opacity: out}}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 78,
          textAlign: 'center',
          color: '#fff',
          padding: '18px 44px',
          borderRadius: 36,
          background: 'rgba(0,0,0,0.45)',
          border: `3px solid ${accent}`,
          transform: `scale(${0.6 + 0.4 * inn}) translateY(${(1 - inn) * -60}px)`,
          opacity: inn,
          textShadow: '0 4px 18px #000',
          maxWidth: '88%',
        }}
      >
        {title}
        {subtitle ? <div style={{fontSize: 46, color: accent, marginTop: 8}}>{subtitle}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------- word-by-word captions ----------
export const Captions: React.FC<{words: Word[]; accent: string; wide: boolean}> = ({words, accent, wide}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunk = wide ? 7 : 4;
  let active = words.findIndex((w) => t >= w.s && t < w.e);
  if (active === -1) {
    active = 0; // in a pause: stay on the last word that started
    words.forEach((w, i) => {
      if (t >= w.s) active = i;
    });
  }
  // groups of up to `chunk` words, never mixing two speakers
  const starts: number[] = [];
  words.forEach((w, i) => {
    const last = starts.length ? starts[starts.length - 1] : -1;
    if (last < 0 || i - last >= chunk || w.n !== words[i - 1].n) starts.push(i);
  });
  let g0 = 0;
  starts.forEach((s) => {
    if (s <= active) g0 = s;
  });
  const g1 = starts.find((s) => s > g0) ?? words.length;
  const shown = words.slice(g0, g1);
  const groupStart = shown[0] ? Math.max(0, Math.floor(shown[0].s * fps)) : 0;
  const pop = spring({frame: frame - groupStart, fps, config: {damping: 12, stiffness: 160}});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: wide ? '7%' : '16%'}}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: wide ? 64 : 72,
          lineHeight: 1.35,
          textAlign: 'center',
          maxWidth: wide ? '80%' : '88%',
          transform: `scale(${0.85 + 0.15 * pop}) translateY(${(1 - pop) * 30}px)`,
          opacity: Math.min(1, pop * 1.5),
        }}
      >
        {shown[0]?.n ? (
          <div style={{marginBottom: 14}}>
            <span
              style={{
                display: 'inline-block',
                fontSize: wide ? 40 : 46,
                color: '#111',
                background: shown[0].c,
                padding: '6px 30px',
                borderRadius: 30,
                boxShadow: `0 0 24px ${shown[0].c}88`,
              }}
            >
              {shown[0].n}
            </span>
          </div>
        ) : null}
        {shown.map((w, i) => {
          const idx = g0 + i;
          const on = idx === active;
          const done = idx < active;
          const wp = on ? spring({frame: frame - Math.floor(w.s * fps), fps, config: {damping: 9, stiffness: 220}}) : 1;
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                margin: '0 16px',
                color: on ? w.c ?? accent : '#fff',
                opacity: done || on ? 1 : 0.8,
                transform: `scale(${on ? 1 + 0.18 * wp : 1})`,
                textShadow: '0 0 6px #000, 0 4px 14px #000, 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000',
              }}
            >
              {w.t}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- end card ----------
const EndCard: React.FC<{text: string; accent: string}> = ({text, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 10}});
  const pulse = 1 + Math.sin(frame / 6) * 0.04;
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', background: 'rgba(0,0,0,0.55)'}}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 84,
          color: '#fff',
          textAlign: 'center',
          padding: '30px 60px',
          borderRadius: 40,
          background: accent + 'dd',
          transform: `scale(${s * pulse})`,
          textShadow: '0 4px 14px #0008',
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

// ---------- main composition ----------
export const Story: React.FC<StoryProps> = (props) => {
  const {scenes, title, subtitle, name, music, endCard, format} = props;
  const accent = props.accent ?? '#ffd24a';
  const bg = props.bg ?? ['#1b1340', '#5b2a86'];
  const {durationInFrames} = useVideoConfig();
  const frame = useCurrentFrame();
  let cursor = 0;

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {scenes.map((scene, i) => {
        const start = cursor;
        const frames = Math.round(scene.duration * FPS);
        cursor += frames;
        const lead = i > 0 ? XFADE : 0;
        return (
          <React.Fragment key={i}>
            <Sequence from={start - lead} durationInFrames={frames + lead}>
              <FadeIn frames={lead}>
                {scene.card ? (
                  <CardScene card={scene.card} accent={accent} bg={bg} />
                ) : (
                  <Picture scene={scene} index={i} frames={frames + lead} sceneKey={name} bg={bg} />
                )}
              </FadeIn>
            </Sequence>
            {scene.audio ? (
              <Sequence from={start} durationInFrames={frames}>
                <Audio src={staticFile(`${name}/${scene.audio}`)} />
              </Sequence>
            ) : null}
            {(scene.audios ?? []).map((a, j) => {
              const off = Math.round(a.at * FPS);
              return (
                <Sequence key={j} from={start + off} durationInFrames={Math.max(1, frames - off)}>
                  <Audio src={staticFile(`${name}/${a.src}`)} />
                </Sequence>
              );
            })}
          </React.Fragment>
        );
      })}

      {/* overlays above all pictures */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${50 + Math.sin(frame / 90) * 25}% 12%, ${accent}30, transparent 55%)`,
          mixBlendMode: 'screen',
        }}
      />
      <Sparkles accent={accent} />

      {(() => {
        let c = 0;
        return scenes.map((scene, i) => {
          const start = c;
          const frames = Math.round(scene.duration * FPS);
          c += frames;
          return (
            <Sequence key={i} from={start} durationInFrames={frames}>
              {scene.card ? null : <Captions words={scene.words} accent={accent} wide={format === 'wide'} />}
            </Sequence>
          );
        });
      })()}

      {props.showTitle === false ? null : (
        <Sequence from={0} durationInFrames={95}>
          <TitleCard title={title} subtitle={subtitle} accent={accent} />
        </Sequence>
      )}

      {endCard ? (
        <Sequence from={Math.max(0, durationInFrames - 75)}>
          <EndCard text={endCard} accent={accent} />
        </Sequence>
      ) : null}

      {music ? (
        <Audio
          src={staticFile(music)}
          loop
          volume={(f) =>
            0.14 *
            interpolate(f, [0, 30, durationInFrames - 45, durationInFrames], [0, 1, 1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      ) : null}
    </AbsoluteFill>
  );
};

const FadeIn: React.FC<{frames: number; children: React.ReactNode}> = ({frames, children}) => {
  const f = useCurrentFrame();
  const o = frames ? interpolate(f, [0, frames], [0, 1], {extrapolateRight: 'clamp'}) : 1;
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};
