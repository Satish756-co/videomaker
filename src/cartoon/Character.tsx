// A reusable 2D cartoon character rig (SVG). Origin = between the feet; units ~ 1 px at scale 1, height ~ 510.
import React from 'react';

export type Look = {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  shoes: string;
  beard?: boolean;
  glasses?: boolean;
  suit?: boolean;
  scar?: boolean;
  curly?: boolean;
  slick?: boolean;
};
export type Hold = 'briefcase' | 'briefcase-open';
export type Pose = {
  walk?: number; // walk-cycle phase (radians)
  walking?: number; // 0..1 amount of walking motion
  front?: [number, number]; // front arm: shoulder, elbow (deg, negative = raise forward)
  back?: [number, number];
  mouth?: number; // 0..1
  blink?: number; // 0..1
  brow?: number; // -1 sad .. 1 angry
  tilt?: number; // head tilt (deg)
  breathe?: number; // phase
  hold?: Hold;
};

const OL = '#2b1b12';
const SW = 4;

const Briefcase: React.FC<{open: boolean}> = ({open}) => (
  <g>
    <path d="M -18 14 Q -18 0 0 0 Q 18 0 18 14" fill="none" stroke="#555" strokeWidth={7} />
    {open ? (
      <>
        <rect x={-62} y={-58} width={124} height={70} rx={8} fill="#a9adb4" stroke={OL} strokeWidth={SW} />
        {[-44, -14, 16].map((cx) => (
          <g key={cx}>
            <rect x={cx} y={-46} width={28} height={50} rx={3} fill="#3f8f4f" stroke="#1d4d27" strokeWidth={2} />
            <rect x={cx} y={-26} width={28} height={9} fill="#cfe9c7" />
          </g>
        ))}
      </>
    ) : null}
    <rect x={-62} y={12} width={124} height={80} rx={8} fill="#c9ccd2" stroke={OL} strokeWidth={SW} />
    <rect x={-8} y={14} width={16} height={10} rx={2} fill="#d4a83a" />
  </g>
);

const Arm: React.FC<{x: number; a: [number, number]; color: string; skin: string; hold?: Hold}> = ({x, a, color, skin, hold}) => (
  <g transform={`translate(${x},-345) rotate(${a[0]})`}>
    <rect x={-15} y={-8} width={30} height={100} rx={15} fill={color} stroke={OL} strokeWidth={SW} />
    <g transform={`translate(0,88) rotate(${a[1]})`}>
      <rect x={-13} y={-6} width={26} height={88} rx={13} fill={color} stroke={OL} strokeWidth={SW} />
      <circle cx={0} cy={92} r={16} fill={skin} stroke={OL} strokeWidth={SW} />
      {hold ? (
        <g transform={`translate(0,96) rotate(${-(a[0] + a[1])})`}>
          <Briefcase open={hold === 'briefcase-open'} />
        </g>
      ) : null}
    </g>
  </g>
);

const Leg: React.FC<{x: number; a: number; pants: string; shoes: string}> = ({x, a, pants, shoes}) => (
  <g transform={`translate(${x},-205) rotate(${a})`}>
    <rect x={-18} y={-5} width={36} height={190} rx={14} fill={pants} stroke={OL} strokeWidth={SW} />
    <rect x={-20} y={178} width={50} height={24} rx={10} fill={shoes} stroke={OL} strokeWidth={SW} />
  </g>
);

export const Character: React.FC<{x: number; y: number; scale: number; facing: 1 | -1; look: Look; pose: Pose}> = ({
  x,
  y,
  scale,
  facing,
  look,
  pose,
}) => {
  const walk = pose.walk ?? 0;
  const wk = pose.walking ?? 0;
  const legA = Math.sin(walk) * 26 * wk;
  const swing = Math.sin(walk) * 22 * wk;
  const bob = -Math.abs(Math.sin(walk)) * 10 * wk + Math.sin(pose.breathe ?? 0) * 2;
  const front = pose.front ?? [4, -8];
  const back = pose.back ?? [4, -8];
  const blink = pose.blink ?? 0;
  const mouth = pose.mouth ?? 0;
  const brow = pose.brow ?? 0;
  const sleeve = look.suit ? '#161616' : look.shirt;
  const {skin, hair} = look;

  return (
    <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
      <ellipse cx={0} cy={2} rx={80} ry={16} fill="#000" opacity={0.25} />
      <Leg x={-22} a={legA} pants={look.pants} shoes={look.shoes} />
      <Leg x={22} a={-legA} pants={look.pants} shoes={look.shoes} />
      <g transform={`translate(0,${bob})`}>
        <Arm x={-55} a={[back[0] - swing, back[1]]} color={sleeve} skin={skin} />
        <rect x={-17} y={-392} width={34} height={44} fill={skin} stroke={OL} strokeWidth={SW} />
        <rect x={-62} y={-362} width={124} height={170} rx={34} fill={look.shirt} stroke={OL} strokeWidth={SW} />
        {look.suit ? (
          <>
            <path
              d="M -62 -330 Q -62 -362 -30 -362 L 0 -280 L 30 -362 Q 62 -362 62 -330 L 62 -196 L -62 -196 Z"
              fill="#161616"
              stroke={OL}
              strokeWidth={SW}
            />
            <path d="M -30 -362 L -8 -300 L 0 -280 M 30 -362 L 8 -300 L 0 -280" stroke="#3a3a3a" strokeWidth={4} fill="none" />
          </>
        ) : (
          <>
            <path d="M -28 -362 L 0 -334 L 28 -362" fill="none" stroke={OL} strokeWidth={SW} />
            <line x1={0} y1={-334} x2={0} y2={-205} stroke={OL} strokeWidth={2} opacity={0.5} />
          </>
        )}
        <rect x={-62} y={-208} width={124} height={16} fill="#1a1a1a" />
        {look.suit ? <rect x={-13} y={-210} width={26} height={20} rx={3} fill="#d4a83a" /> : null}

        {/* head */}
        <g transform={`translate(0,-385) rotate(${pose.tilt ?? 0})`}>
          <circle cx={-52} cy={-55} r={12} fill={skin} stroke={OL} strokeWidth={SW} />
          <circle cx={52} cy={-55} r={12} fill={skin} stroke={OL} strokeWidth={SW} />
          <ellipse cx={0} cy={-58} rx={52} ry={60} fill={skin} stroke={OL} strokeWidth={SW} />
          {look.beard ? (
            <path d="M -50 -62 Q -50 4 0 6 Q 50 4 50 -62 Q 44 -30 22 -26 Q 0 -32 -22 -26 Q -44 -30 -50 -62 Z" fill={hair} />
          ) : null}
          {look.beard ? <path d="M -22 -34 Q 0 -46 22 -34 Q 0 -39 -22 -34 Z" fill={hair} stroke={hair} strokeWidth={5} /> : null}
          <ellipse cx={0} cy={-22 + mouth * 3} rx={13 - mouth * 2} ry={2 + mouth * 12} fill="#5b1d1d" stroke={OL} strokeWidth={2.5} />
          <path d="M 3 -64 Q 11 -46 0 -44" fill="none" stroke={OL} strokeWidth={3} />
          {look.glasses ? (
            <g>
              <rect x={-42} y={-80} width={36} height={23} rx={8} fill="#0d0d0d" stroke="#000" strokeWidth={3} />
              <rect x={6} y={-80} width={36} height={23} rx={8} fill="#0d0d0d" stroke="#000" strokeWidth={3} />
              <line x1={-6} y1={-72} x2={6} y2={-72} stroke="#000" strokeWidth={4} />
              <rect x={-36} y={-77} width={10} height={5} rx={2} fill="#555" />
              <rect x={12} y={-77} width={10} height={5} rx={2} fill="#555" />
            </g>
          ) : (
            [-20, 20].map((ex) =>
              blink > 0.5 ? (
                <line key={ex} x1={ex - 9} y1={-68} x2={ex + 9} y2={-68} stroke={OL} strokeWidth={4} strokeLinecap="round" />
              ) : (
                <g key={ex}>
                  <ellipse cx={ex} cy={-68} rx={10} ry={8} fill="#fff" stroke={OL} strokeWidth={2.5} />
                  <circle cx={ex + 3} cy={-67} r={5} fill="#1a0f0a" />
                </g>
              ),
            )
          )}
          {[-20, 20].map((ex) => {
            const inner = ex > 0 ? ex - 10 : ex + 10;
            const outer = ex > 0 ? ex + 12 : ex - 12;
            return (
              <line
                key={ex}
                x1={inner}
                y1={-84 + brow * 6}
                x2={outer}
                y2={-88 - brow * 2}
                stroke={hair}
                strokeWidth={6}
                strokeLinecap="round"
              />
            );
          })}
          {look.scar ? <path d="M 24 -50 L 37 -37 M 27 -40 L 34 -47" stroke="#a33" strokeWidth={3} /> : null}
          {look.slick ? (
            <path d="M -54 -70 Q -60 -142 10 -144 Q 66 -138 54 -70 Q 50 -112 10 -114 Q -30 -112 -54 -70 Z" fill={hair} stroke={OL} strokeWidth={3} />
          ) : (
            <>
              <path
                d="M -54 -66 Q -62 -128 0 -126 Q 62 -128 54 -66 Q 46 -98 18 -100 Q -10 -92 -30 -100 Q -50 -96 -54 -66 Z"
                fill={hair}
                stroke={OL}
                strokeWidth={3}
              />
              {look.curly
                ? [-44, -28, -12, 4, 20, 36, 48].map((cx, i) => (
                    <circle key={cx} cx={cx} cy={-114 - (i % 2) * 8} r={17} fill={hair} />
                  ))
                : null}
            </>
          )}
        </g>
        <Arm x={55} a={[front[0] + swing, front[1]]} color={sleeve} skin={skin} hold={pose.hold} />
      </g>
    </g>
  );
};
