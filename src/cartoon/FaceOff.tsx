// Cartoon test scene: Vikram offers cash, Arjun refuses, Vikram laughs. Lip-sync from the real voice clips.
import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/NotoSansTelugu';
import {Character, Look} from './Character';
import {Captions, Word} from '../Story';

const {fontFamily} = loadFont();
export const INTRO = 2.6;
export type FaceOffProps = {
  name: string;
  audios: {src: string; at: number; who: string; env?: number[]}[]; // env = loudness per frame (from prepare.py)
  words: Word[];
  duration: number;
};

const ARJUN: Look = {skin: '#b5774d', hair: '#1b120d', shirt: '#1f3b73', pants: '#1a1a22', shoes: '#2a2a2a', beard: true, scar: true, curly: true};
const VIKRAM: Look = {skin: '#c28a5e', hair: '#0e0b09', shirt: '#0f0f0f', pants: '#121212', shoes: '#050505', beard: true, glasses: true, suit: true, slick: true};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const mono = (a: number[]) => a.map((v, i) => (i ? Math.max(v, a[i - 1] + 0.01 * i) : v));

const mouthAt = (env: number[] | undefined, frame: number, startFrame: number) => {
  const f = frame - startFrame;
  if (!env || f < 0 || f >= env.length) return 0;
  const v = (env[f] + (env[f - 1] ?? env[f]) + (env[f + 1] ?? env[f])) / 3; // light smoothing
  return Math.min(1, v * 1.1);
};

const Palm: React.FC<{x: number; y: number; h: number; t: number}> = ({x, y, h, t}) => {
  const sway = Math.sin(t * 1.3 + x) * 4;
  return (
    <g transform={`translate(${x},${y}) rotate(${sway * 0.3})`}>
      <path d={`M -10 0 Q 20 ${-h / 2} 6 ${-h} L 18 ${-h} Q 36 ${-h / 2} 12 0 Z`} fill="#6b4a2b" />
      {[-70, -35, 0, 35, 70, 110, -110].map((a, i) => (
        <path
          key={i}
          transform={`translate(12,${-h}) rotate(${a + sway * (1 + (i % 3))})`}
          d="M 0 0 Q 60 -30 130 10 Q 60 -8 0 0 Z"
          fill={i % 2 ? '#2f6b34' : '#3d8241'}
        />
      ))}
    </g>
  );
};

const House: React.FC<{x: number; y: number; w: number; h: number}> = ({x, y, w, h}) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={0} y={-h} width={w} height={h} fill="#e8d3a8" stroke="#8a6a44" strokeWidth={3} />
    <polygon points={`${-20},${-h} ${w / 2},${-h - 90} ${w + 20},${-h}`} fill="#a0422a" stroke="#6b2a1a" strokeWidth={3} />
    <rect x={w * 0.15} y={-h * 0.6} width={w * 0.22} height={h * 0.6} fill="#6b4a2b" />
    <rect x={w * 0.58} y={-h * 0.72} width={w * 0.24} height={h * 0.28} fill="#3a5a7a" stroke="#8a6a44" strokeWidth={3} />
  </g>
);

const Car: React.FC<{x: number; y: number; spin: number}> = ({x, y, spin}) => (
  <g transform={`translate(${x},${y})`}>
    <path d="M -230 -40 L -230 -120 Q -228 -150 -190 -152 L -150 -152 L -110 -230 Q -100 -245 -70 -245 L 120 -245 Q 150 -245 165 -220 L 200 -152 Q 232 -150 232 -110 L 232 -40 Z" fill="#111" stroke="#000" strokeWidth={4} />
    <path d="M -95 -160 L -62 -225 L 30 -225 L 30 -160 Z M 45 -160 L 45 -225 L 130 -225 L 162 -160 Z" fill="#2b3a4a" opacity={0.9} />
    <rect x={200} y={-140} width={28} height={18} rx={5} fill="#ffe9a0" />
    {[-140, 140].map((wx) => (
      <g key={wx} transform={`translate(${wx},-40) rotate(${spin})`}>
        <circle r={46} fill="#0a0a0a" />
        <circle r={22} fill="#777" />
        <rect x={-3} y={-22} width={6} height={44} fill="#333" />
      </g>
    ))}
  </g>
);

export const FaceOff: React.FC<FaceOffProps> = ({name, audios, words, duration}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const mouths = audios.map((a) => mouthAt(a.env, frame, Math.round((INTRO + a.at) * fps)));
  const startOf = (who: string) => {
    const a = audios.find((x) => x.who === who);
    return a ? INTRO + a.at : INTRO + duration;
  };
  const mouthOf = (who: string) => audios.reduce((m, a, i) => (a.who === who ? Math.max(m, mouths[i]) : m), 0);
  const vS = startOf('VIKRAM');
  const aS = startOf('ARJUN');
  const nS = startOf('N');
  const end = INTRO + duration;

  // entrances
  const ax = interpolate(t, [0.2, 2.3], [-160, 280], {...clamp, easing: Easing.out(Easing.quad)});
  const aWalk = interpolate(t, [0.2, 0.4, 2.0, 2.4], [0, 1, 1, 0], clamp);
  const vx = interpolate(t, [0.7, 2.6], [1260, 800], {...clamp, easing: Easing.out(Easing.quad)});
  const vWalk = interpolate(t, [0.7, 0.9, 2.3, 2.7], [0, 1, 1, 0], clamp);
  const carX = interpolate(t, [0, 1.3], [1750, 930], {...clamp, easing: Easing.out(Easing.cubic)});

  // acting
  const offer = interpolate(t, mono([vS + 0.2, vS + 0.9, aS + 0.3, aS + 0.9]), [0, 1, 1, 0], clamp);
  const stop = interpolate(t, mono([aS - 0.1, aS + 0.5, nS + 1.2, nS + 1.8]), [0, 1, 1, 0.3], clamp);
  const laugh = interpolate(t, mono([nS + 0.3, nS + 0.8]), [0, 1], clamp);
  const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
  const blink = (off: number) => (((t + off) % 3.3) < 0.13 ? 1 : 0);

  // camera: drift toward whoever is speaking
  const camT = mono([0, INTRO, vS + 0.05, vS + 0.85, aS, aS + 0.8, nS, nS + 0.9, end + 1]);
  const ease = Easing.inOut(Easing.cubic);
  const camX = interpolate(t, camT, [540, 540, 540, 700, 700, 380, 380, 760, 780], {...clamp, easing: ease});
  const camZ = interpolate(t, camT, [1.0, 1.03, 1.03, 1.14, 1.14, 1.18, 1.18, 1.28, 1.32], {...clamp, easing: ease});
  const CY = 1050;
  const par = (k: number) => `translate(${(camX - 540) * k},0)`; // far layers move less

  const puffs = (x0: (tt: number) => number, from: number, to: number) =>
    new Array(10).fill(0).map((_, k) => {
      const tk = from + k * 0.22;
      const age = t - tk;
      if (tk > to || age < 0 || age > 0.8) return null;
      return <circle key={k} cx={x0(tk) + (k % 2 ? 20 : -20)} cy={1555} r={10 + age * 45} fill="#d8b98a" opacity={0.4 * (1 - age / 0.8)} />;
    });
  const axAt = (tt: number) => interpolate(tt, [0.2, 2.3], [-160, 280], {...clamp, easing: Easing.out(Easing.quad)});
  const vxAt = (tt: number) => interpolate(tt, [0.7, 2.6], [1260, 800], {...clamp, easing: Easing.out(Easing.quad)});

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff8a3d" />
            <stop offset="0.55" stopColor="#ffc983" />
            <stop offset="1" stopColor="#fff0d2" />
          </linearGradient>
          <radialGradient id="sun">
            <stop offset="0" stopColor="#fff6c8" />
            <stop offset="0.35" stopColor="#ffd27a" stopOpacity={0.9} />
            <stop offset="1" stopColor="#ffb04a" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d6ab72" />
            <stop offset="1" stopColor="#a87a48" />
          </linearGradient>
          <radialGradient id="vig">
            <stop offset="0.55" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor="#000" stopOpacity={0.4} />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#sky)" />
        <circle cx={800} cy={760 + Math.sin(t / 3) * 6} r={260} fill="url(#sun)" />
        {[0, 1, 2].map((i) => {
          const bx = ((t * 60 + i * 380) % 1400) - 160;
          const flap = Math.sin(t * 10 + i) * 10;
          return (
            <path key={i} d={`M ${bx} ${420 + i * 70} q 18 ${-12 - flap} 36 0 q 18 ${-12 - flap} 36 0`} fill="none" stroke="#5a3a2a" strokeWidth={4} />
          );
        })}

        <g transform={`translate(${540 - camX * camZ},${CY - CY * camZ}) scale(${camZ})`}>
          <g transform={par(0.7)}>
            <path d="M -400 1260 Q -100 1080 250 1210 Q 520 1100 820 1200 Q 1150 1070 1500 1250 L 1500 1300 L -400 1300 Z" fill="#c98b5a" opacity={0.55} />
          </g>
          <g transform={par(0.45)}>
            <Palm x={-60} y={1290} h={520} t={t} />
            <Palm x={1120} y={1290} h={480} t={t + 2} />
            <House x={-260} y={1290} w={260} h={190} />
            <House x={1000} y={1290} w={300} h={210} />
          </g>
          <g transform={par(0.25)}>
            <Palm x={170} y={1300} h={430} t={t + 1} />
            <g transform="translate(540,1300)">
              <rect x={-280} y={-330} width={560} height={330} fill="#9aa3a6" stroke="#4a4f52" strokeWidth={4} />
              <path d="M -310 -330 L 310 -330 L 280 -380 L -280 -380 Z" fill="#7d8588" stroke="#4a4f52" strokeWidth={4} />
              {new Array(9).fill(0).map((_, i) => (
                <line key={i} x1={-270 + i * 68} y1={-378} x2={-286 + i * 70} y2={-332} stroke="#5f6669" strokeWidth={3} />
              ))}
              <rect x={-170} y={-250} width={340} height={250} fill="#2a2420" />
              <rect x={-210} y={-320} width={420} height={60} rx={8} fill="#f3e2b0" stroke="#6b4a2b" strokeWidth={4} />
              <text x={0} y={-278} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={36} fill="#8a1f1f">
                ఫ్రెండ్స్ గ్యారేజ్
              </text>
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={-240} cy={-30 - i * 42} r={30} fill="#1c1c1c" stroke="#444" strokeWidth={8} />
              ))}
            </g>
          </g>
          <rect x={-600} y={1290} width={2300} height={900} fill="url(#ground)" />
          <path d="M -600 1500 Q 540 1440 1700 1500 L 1700 1640 Q 540 1580 -600 1640 Z" fill="#e0c08e" opacity={0.6} />
          {new Array(18).fill(0).map((_, i) => (
            <circle key={i} cx={random(`d${i}`) * 1400 - 160 + ((t * 25) % 200)} cy={1320 + random(`e${i}`) * 500} r={2 + random(`r${i}`) * 3} fill="#fff3d6" opacity={0.35} />
          ))}

          <Car x={carX} y={1450} spin={carX * 0.6} />
          {puffs(axAt, 0.3, 2.1)}
          {puffs(vxAt, 0.8, 2.4)}

          <Character
            x={vx}
            y={1560}
            scale={1.75}
            facing={-1}
            look={VIKRAM}
            pose={{
              walk: t * 8.5,
              walking: vWalk,
              front: [lerp(4, -45, offer), lerp(-8, -38, offer)],
              back: [8, -4],
              hold: offer > 0.6 ? 'briefcase-open' : 'briefcase',
              mouth: Math.max(mouthOf('VIKRAM'), laugh * (0.45 + 0.45 * Math.abs(Math.sin(t * 16)))),
              blink: blink(1.1),
              brow: 0.35,
              tilt: mouthOf('VIKRAM') * 3 - laugh * (9 + Math.sin(t * 16) * 2),
              breathe: t * 2,
            }}
          />
          <Character
            x={ax}
            y={1560}
            scale={1.75}
            facing={1}
            look={ARJUN}
            pose={{
              walk: t * 8.5,
              walking: aWalk,
              front: [lerp(4, -80, stop), lerp(-8, -92, stop)],
              back: [6, -6],
              mouth: mouthOf('ARJUN'),
              blink: blink(0),
              brow: 0.25 + 0.65 * stop,
              tilt: mouthOf('ARJUN') * 2,
              breathe: t * 2 + 1,
            }}
          />
        </g>
        <rect width={1080} height={1920} fill="url(#vig)" />
        <rect width={1080} height={1920} fill="#7a0000" opacity={0.22 * laugh} />
      </svg>

      <Sequence from={Math.round(INTRO * fps)} durationInFrames={Math.ceil(duration * fps)}>
        <Captions words={words} accent="#ffd24a" wide={false} />
      </Sequence>
      {audios.map((a, i) => (
        <Sequence key={i} from={Math.round((INTRO + a.at) * fps)}>
          <Audio src={staticFile(`${name}/${a.src}`)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
