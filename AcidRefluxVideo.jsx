import { useState, useEffect, useRef } from "react";

const W = 1080;
const H = 1920;
const SAFE_TOP = 150;
const SAFE_BOTTOM = 170;
const SAFE_SIDE = 60;
const FPS = 30;
const TOTAL_FRAMES = 30 * FPS;
const SCENE_FRAMES = 6 * FPS; // 6 seconds per scene
const TRANSITION = 12;

// ─── Spring physics ───────────────────────────────────────────────────────────
function spring(frame, { damping = 200, stiffness = 200, from = 0, to = 1 } = {}) {
  if (frame <= 0) return from;
  const dt = 1 / FPS;
  let pos = from, vel = 0;
  for (let i = 0; i < frame; i++) {
    const force = -stiffness * (pos - to) - damping * vel * dt;
    vel += force * dt;
    pos += vel * dt;
  }
  return pos;
}

function interpolate(val, [i0, i1], [o0, o1], clamp = true) {
  const t = (val - i0) / (i1 - i0);
  const tc = clamp ? Math.min(1, Math.max(0, t)) : t;
  return o0 + (o1 - o0) * tc;
}

// ─── Colors ──────────────────────────────────────────────────────────────────
const C = {
  bg: "#0a0a0a",
  white: "#ffffff",
  indigo: "#6366f1",
  indigoLight: "#818cf8",
  green: "#22c55e",
  greenLight: "#86efac",
  orange: "#f97316",
  orangeLight: "#fdba74",
  red: "#ef4444",
  redLight: "#fca5a5",
  muted: "#94a3b8",
  dim: "#1e1e2e",
  dimLight: "#2d2d44",
};

// ─── Shared UI ────────────────────────────────────────────────────────────────
function SceneWrapper({ children, opacity = 1 }) {
  return (
    <div style={{
      position: "absolute", inset: 0,
      background: C.bg,
      opacity,
      fontFamily: "'Inter', sans-serif",
      overflow: "hidden",
    }}>
      {children}
    </div>
  );
}

function Headline({ text, frame, delay = 0, y, fontSize = 72 }) {
  const f = Math.max(0, frame - delay);
  const sc = spring(f, { damping: 200, from: 0.7, to: 1 });
  const op = interpolate(f, [0, 15], [0, 1]);
  return (
    <div style={{
      position: "absolute", left: SAFE_SIDE, right: SAFE_SIDE, top: y,
      textAlign: "center",
      opacity: op, transform: `scale(${sc})`,
      fontSize, fontWeight: 800, color: C.white, lineHeight: 1.15,
    }}>
      {text}
    </div>
  );
}

function Body({ text, frame, delay = 0, y, color = C.muted }) {
  const f = Math.max(0, frame - delay);
  const tx = interpolate(f, [0, 20], [40, 0]);
  const op = interpolate(f, [0, 20], [0, 1]);
  return (
    <div style={{
      position: "absolute", left: SAFE_SIDE + 20, right: SAFE_SIDE + 20, top: y,
      opacity: op, transform: `translateY(${tx}px)`,
      fontSize: 42, fontWeight: 400, color, lineHeight: 1.5, textAlign: "center",
    }}>
      {text}
    </div>
  );
}

function Accent({ children, style }) {
  return <span style={{ color: C.indigo, fontWeight: 700, ...style }}>{children}</span>;
}

// ─── SVG Stroke Animation ─────────────────────────────────────────────────────
function AnimatedPath({ d, stroke, strokeWidth = 3, totalLength = 300, frame, delay = 0, fill = "none" }) {
  const f = Math.max(0, frame - delay);
  const progress = interpolate(f, [0, 40], [0, 1]);
  const offset = totalLength * (1 - progress);
  return (
    <path
      d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth}
      strokeDasharray={totalLength}
      strokeDashoffset={offset}
      strokeLinecap="round" strokeLinejoin="round"
    />
  );
}

// ─── Scene 1: Normal System ───────────────────────────────────────────────────
function Scene1({ frame }) {
  const pulseScale = 1 + 0.03 * Math.sin(frame / 8);

  return (
    <SceneWrapper>
      {/* Background glow */}
      <div style={{
        position: "absolute", left: "50%", top: 900,
        width: 600, height: 600,
        background: `radial-gradient(circle, ${C.orange}22 0%, transparent 70%)`,
        transform: "translateX(-50%)",
        borderRadius: "50%",
      }} />

      <Headline text="Your stomach is a chemical reactor" frame={frame} y={SAFE_TOP + 40} fontSize={68} />

      <Body
        text="Every meal triggers a flood of hydrochloric acid — strong enough to dissolve metal. One valve keeps it sealed inside."
        frame={frame} delay={15} y={SAFE_TOP + 260}
      />

      {/* Body diagram */}
      <svg
        viewBox="0 0 1080 900"
        style={{ position: "absolute", left: 0, top: 600, width: "100%", height: 900 }}
      >
        {/* Esophagus tube */}
        <AnimatedPath
          d="M 480 50 C 475 150 470 200 465 280"
          stroke={C.muted} strokeWidth={28} frame={frame} delay={10} totalLength={250}
        />
        <AnimatedPath
          d="M 600 50 C 605 150 610 200 615 280"
          stroke={C.muted} strokeWidth={28} frame={frame} delay={10} totalLength={250}
        />

        {/* Stomach body */}
        {frame > 20 && (
          <ellipse
            cx={540} cy={460}
            rx={spring(Math.max(0, frame - 20), { damping: 120, from: 0, to: 200 })}
            ry={spring(Math.max(0, frame - 20), { damping: 120, from: 0, to: 170 })}
            fill={C.dim} stroke={C.orange} strokeWidth={4}
            style={{ transform: `scale(${pulseScale})`, transformOrigin: "540px 460px" }}
          />
        )}

        {/* Acid fill */}
        {frame > 30 && (() => {
          const f2 = Math.max(0, frame - 30);
          const h = interpolate(f2, [0, 40], [460, 380]);
          const op = interpolate(f2, [0, 20], [0, 0.7]);
          return (
            <ellipse cx={540} cy={h + 80} rx={175} ry={80}
              fill={C.orange} opacity={op}
            />
          );
        })()}

        {/* LES valve */}
        {frame > 25 && (() => {
          const f3 = Math.max(0, frame - 25);
          const sc = spring(f3, { damping: 200, from: 0, to: 1 });
          return (
            <g transform={`translate(540, 290) scale(${sc})`} style={{ transformOrigin: "0 0" }}>
              <rect x={-80} y={-18} width={160} height={36} rx={18}
                fill={C.indigo} opacity={0.9}
              />
              <text x={0} y={6} textAnchor="middle"
                fill={C.white} fontSize={26} fontWeight={700} fontFamily="Inter">
                LES Valve
              </text>
            </g>
          );
        })()}

        {/* Labels */}
        {frame > 35 && (() => {
          const op = interpolate(Math.max(0, frame - 35), [0, 15], [0, 1]);
          return (
            <>
              {[
                { x: 250, y: 200, text: "Esophagus", line: [390, 200, 465, 250] },
                { x: 800, y: 440, text: "Stomach", line: [735, 440, 680, 450] },
                { x: 800, y: 560, text: "HCl Acid", line: [740, 560, 700, 530], color: C.orange },
              ].map(({ x, y, text, line, color }) => (
                <g key={text} opacity={op}>
                  <line x1={line[0]} y1={line[1]} x2={line[2]} y2={line[3]}
                    stroke={C.muted} strokeWidth={2} strokeDasharray="6,4" />
                  <text x={x} y={y} textAnchor="middle"
                    fill={color || C.muted} fontSize={32} fontWeight={600} fontFamily="Inter">
                    {text}
                  </text>
                </g>
              ))}
            </>
          );
        })()}
      </svg>

      {/* Bottom label */}
      <div style={{
        position: "absolute", bottom: SAFE_BOTTOM + 40, left: SAFE_SIDE, right: SAFE_SIDE,
        textAlign: "center",
        opacity: interpolate(Math.max(0, frame - 40), [0, 15], [0, 1]),
        fontSize: 36, fontWeight: 600, color: C.green,
      }}>
        ✓ Normal function — sealed tight
      </div>
    </SceneWrapper>
  );
}

// ─── Scene 2: Valve Fails ─────────────────────────────────────────────────────
function Scene2({ frame }) {
  const valveAngle = interpolate(frame, [20, 50], [0, 45]);
  const particleCount = 18;

  return (
    <SceneWrapper>
      <Headline text="When the seal breaks open" frame={frame} y={SAFE_TOP + 40} fontSize={72} />
      <Body
        text="The LES weakens and relaxes at the wrong moment. The gate swings open — and acid surges upward."
        frame={frame} delay={15} y={SAFE_TOP + 240}
      />

      <svg viewBox="0 0 1080 1100" style={{ position: "absolute", left: 0, top: 550, width: "100%", height: 1100 }}>
        {/* Esophagus */}
        <rect x={486} y={0} width={108} height={420} rx={20} fill={C.dim} stroke={C.muted} strokeWidth={3} />

        {/* Stomach */}
        <ellipse cx={540} cy={640} rx={210} ry={185} fill={C.dim} stroke={C.orange} strokeWidth={4} />

        {/* Acid pool */}
        <ellipse cx={540} cy={710} rx={185} ry={90} fill={C.orange} opacity={0.6} />

        {/* LES valve — rotates open */}
        {frame > 15 && (
          <g transform={`translate(540, 430)`}>
            <rect x={-100} y={-15} width={200} height={30} rx={15}
              fill={C.red} opacity={0.9}
              transform={`rotate(${valveAngle})`}
            />
            <rect x={-100} y={-15} width={200} height={30} rx={15}
              fill={C.red} opacity={0.9}
              transform={`rotate(${-valveAngle})`}
            />
          </g>
        )}

        {/* Acid particles shooting up */}
        {frame > 30 && Array.from({ length: particleCount }, (_, i) => {
          const seed = (i * 137.5) % 1;
          const delay = Math.floor(i * 3);
          const f = Math.max(0, frame - 30 - delay);
          const progress = interpolate(f, [0, 35], [0, 1]);
          const x = 490 + seed * 100;
          const y = 430 - progress * (200 + seed * 150);
          const size = 8 + seed * 12;
          const op = interpolate(f, [0, 5], [0, 0.9]) * (1 - interpolate(f, [25, 35], [0, 1]));
          return (
            <circle key={i} cx={x} cy={y} r={size}
              fill={C.orange} opacity={op}
            />
          );
        })}

        {/* Warning icon */}
        {frame > 40 && (() => {
          const f4 = Math.max(0, frame - 40);
          const sc = spring(f4, { damping: 80, from: 0, to: 1 });
          const pulse = 1 + 0.08 * Math.sin(frame / 5);
          return (
            <g transform={`translate(540, 280) scale(${sc * pulse})`}>
              <polygon points="0,-55 50,45 -50,45" fill={C.red} opacity={0.2} />
              <polygon points="0,-55 50,45 -50,45" fill="none" stroke={C.red} strokeWidth={4} />
              <text x={0} y={26} textAnchor="middle" fill={C.red} fontSize={52} fontWeight={800} fontFamily="Inter">!</text>
            </g>
          );
        })()}

        {/* Labels */}
        {frame > 45 && (() => {
          const op = interpolate(Math.max(0, frame - 45), [0, 15], [0, 1]);
          return (
            <>
              <text x={720} y={440} fill={C.red} fontSize={34} fontWeight={700} fontFamily="Inter" opacity={op}>
                LES opens
              </text>
              <text x={720} y={700} fill={C.orange} fontSize={34} fontWeight={700} fontFamily="Inter" opacity={op}>
                Acid rises
              </text>
              <line x1={695} y1={430} x2={650} y2={430} stroke={C.red} strokeWidth={2} strokeDasharray="5,4" opacity={op} />
              <line x1={695} y1={690} x2={660} y2={680} stroke={C.orange} strokeWidth={2} strokeDasharray="5,4" opacity={op} />
            </>
          );
        })()}
      </svg>
    </SceneWrapper>
  );
}

// ─── Scene 3: Why It Burns ────────────────────────────────────────────────────
function Scene3({ frame }) {
  return (
    <SceneWrapper>
      <Headline text="Acid meets tissue that can't handle it" frame={frame} y={SAFE_TOP + 40} fontSize={62} />
      <Body
        text="The stomach is armored with mucus. The esophagus has no protection — so acid contact causes burning pain."
        frame={frame} delay={15} y={SAFE_TOP + 240}
      />

      <svg viewBox="0 0 1080 1100" style={{ position: "absolute", left: 0, top: 580, width: "100%", height: 1100 }}>

        {/* ── Left: Stomach (protected) ── */}
        {frame > 15 && (() => {
          const f2 = Math.max(0, frame - 15);
          const sc = spring(f2, { damping: 180, from: 0, to: 1 });
          return (
            <g transform={`translate(270, 350) scale(${sc})`} style={{ transformOrigin: "0 0" }}>
              {/* Wall */}
              <rect x={-160} y={-180} width={320} height={360} rx={24}
                fill={C.dim} stroke={C.muted} strokeWidth={3} />
              {/* Mucus layer */}
              {[0, 1, 2, 3].map(i => (
                <ellipse key={i} cx={-100 + i * 70} cy={120}
                  rx={28} ry={45}
                  fill={C.green} opacity={0.45 - i * 0.05}
                />
              ))}
              <text x={0} y={-110} textAnchor="middle"
                fill={C.white} fontSize={34} fontWeight={700} fontFamily="Inter">Stomach</text>
              <text x={0} y={-70} textAnchor="middle"
                fill={C.green} fontSize={26} fontFamily="Inter">🛡 Mucus armor</text>

              {/* Acid drop — bounces off */}
              {frame > 50 && (() => {
                const fp = Math.max(0, frame - 50);
                const bounceY = interpolate(fp, [0, 20], [-80, 80]) - Math.abs(Math.sin(fp / 6) * 40);
                return (
                  <g transform={`translate(0, ${bounceY})`}>
                    <circle cx={0} cy={0} r={18} fill={C.orange} opacity={0.85} />
                    <text x={40} y={5} fill={C.green} fontSize={30} fontFamily="Inter">✓ Bounces off</text>
                  </g>
                );
              })()}
            </g>
          );
        })()}

        {/* ── Right: Esophagus (unprotected) ── */}
        {frame > 25 && (() => {
          const f3 = Math.max(0, frame - 25);
          const sc = spring(f3, { damping: 180, from: 0, to: 1 });
          return (
            <g transform={`translate(810, 350) scale(${sc})`} style={{ transformOrigin: "0 0" }}>
              {/* Wall */}
              <rect x={-160} y={-180} width={320} height={360} rx={24}
                fill={C.dim} stroke={C.muted} strokeWidth={3} />
              {/* No mucus — bare tissue lines */}
              {[-80, -20, 40, 100].map((x, i) => (
                <line key={i} x1={x} y1={60} x2={x} y2={140}
                  stroke={C.redLight} strokeWidth={2} opacity={0.4} />
              ))}
              <text x={0} y={-110} textAnchor="middle"
                fill={C.white} fontSize={34} fontWeight={700} fontFamily="Inter">Esophagus</text>
              <text x={0} y={-70} textAnchor="middle"
                fill={C.red} fontSize={26} fontFamily="Inter">✗ No protection</text>

              {/* Burn effect */}
              {frame > 55 && (() => {
                const fp2 = Math.max(0, frame - 55);
                const burnR = interpolate(fp2, [0, 30], [0, 90]);
                const op = interpolate(fp2, [0, 10], [0, 0.5]);
                return (
                  <>
                    <circle cx={0} cy={80} r={burnR} fill={C.red} opacity={op} />
                    <text x={0} y={185} textAnchor="middle"
                      fill={C.red} fontSize={28} fontFamily="Inter" opacity={op}>
                      Burning pain
                    </text>
                  </>
                );
              })()}
            </g>
          );
        })()}

        {/* Divider */}
        {frame > 20 && (
          <line x1={540} y1={100} x2={540} y2={700}
            stroke={C.muted} strokeWidth={2} strokeDasharray="8,6"
            opacity={interpolate(Math.max(0, frame - 20), [0, 15], [0, 0.4])}
          />
        )}

        {/* Bottom callout */}
        {frame > 65 && (() => {
          const op = interpolate(Math.max(0, frame - 65), [0, 20], [0, 1]);
          return (
            <g opacity={op}>
              <rect x={140} y={780} width={800} height={100} rx={20}
                fill={C.dimLight} stroke={C.indigo} strokeWidth={2} />
              <text x={540} y={840} textAnchor="middle"
                fill={C.indigoLight} fontSize={34} fontWeight={600} fontFamily="Inter">
                This burning sensation = Heartburn
              </text>
            </g>
          );
        })()}
      </svg>
    </SceneWrapper>
  );
}

// ─── Scene 4: Triggers ────────────────────────────────────────────────────────
const TRIGGERS = [
  { label: "Fatty foods", emoji: "🍕", angle: -90 },
  { label: "Caffeine", emoji: "☕", angle: -18 },
  { label: "Alcohol", emoji: "🍺", angle: 54 },
  { label: "Lying down", emoji: "🛌", angle: 126 },
  { label: "Obesity", emoji: "⚖️", angle: 198 },
];

function Scene4({ frame }) {
  const cx = 540, cy = 680;
  const R = 310;

  // Count-up stat
  const statVal = Math.round(interpolate(Math.max(0, frame - 50), [0, 40], [0, 40)));

  return (
    <SceneWrapper>
      <Headline text="5 triggers that loosen the LES" frame={frame} y={SAFE_TOP + 40} fontSize={72} />
      <Body
        text="Each one weakens the valve or raises stomach pressure — forcing acid upward more easily."
        frame={frame} delay={15} y={SAFE_TOP + 230}
      />

      <svg viewBox="0 0 1080 1200" style={{ position: "absolute", left: 0, top: 540, width: "100%", height: 1200 }}>

        {/* Center node */}
        {frame > 20 && (() => {
          const sc = spring(Math.max(0, frame - 20), { damping: 200, from: 0, to: 1 });
          return (
            <g transform={`translate(${cx}, ${cy}) scale(${sc})`}>
              <circle cx={0} cy={0} r={90} fill={C.red} opacity={0.15} />
              <circle cx={0} cy={0} r={90} fill="none" stroke={C.red} strokeWidth={3} />
              <text x={0} y={-16} textAnchor="middle"
                fill={C.red} fontSize={24} fontWeight={700} fontFamily="Inter">Weakened</text>
              <text x={0} y={14} textAnchor="middle"
                fill={C.red} fontSize={24} fontWeight={700} fontFamily="Inter">LES</text>
            </g>
          );
        })()}

        {/* Trigger nodes and connector lines */}
        {TRIGGERS.map(({ label, emoji, angle }, i) => {
          const delay = 25 + i * 10;
          const f = Math.max(0, frame - delay);
          const sc = spring(f, { damping: 200, from: 0, to: 1 });
          const rad = (angle * Math.PI) / 180;
          const tx = cx + R * Math.cos(rad);
          const ty = cy + R * Math.sin(rad);
          const lx1 = cx + 92 * Math.cos(rad);
          const ly1 = cy + 92 * Math.sin(rad);
          const lx2 = tx - 70 * Math.cos(rad);
          const ly2 = ty - 70 * Math.sin(rad);
          const lineProgress = interpolate(f, [8, 28], [0, 1]);

          return (
            <g key={label}>
              {/* Connector */}
              {f > 8 && (
                <line
                  x1={lx1} y1={ly1}
                  x2={lx1 + (lx2 - lx1) * lineProgress}
                  y2={ly1 + (ly2 - ly1) * lineProgress}
                  stroke={C.indigo} strokeWidth={2.5} strokeDasharray="8,5"
                  opacity={0.6}
                />
              )}
              {/* Node */}
              <g transform={`translate(${tx}, ${ty}) scale(${sc})`}>
                <circle cx={0} cy={0} r={68}
                  fill={C.dim} stroke={C.indigo} strokeWidth={3} />
                <text x={0} y={-12} textAnchor="middle" fontSize={38} fontFamily="Inter">{emoji}</text>
                <text x={0} y={20} textAnchor="middle"
                  fill={C.white} fontSize={22} fontWeight={600} fontFamily="Inter">{label.split(" ")[0]}</text>
                {label.split(" ")[1] && (
                  <text x={0} y={44} textAnchor="middle"
                    fill={C.white} fontSize={22} fontWeight={600} fontFamily="Inter">{label.split(" ")[1]}</text>
                )}
              </g>
            </g>
          );
        })}

        {/* Count-up stat */}
        {frame > 55 && (() => {
          const op = interpolate(Math.max(0, frame - 55), [0, 15], [0, 1]);
          return (
            <g opacity={op}>
              <rect x={200} y={1020} width={680} height={110} rx={22}
                fill={C.dimLight} stroke={C.green} strokeWidth={2} />
              <text x={540} y={1083} textAnchor="middle"
                fill={C.white} fontSize={38} fontFamily="Inter" fontWeight={400}>
                <tspan fill={C.green} fontWeight={800} fontSize={54}>{statVal}%</tspan>
                {" "}of adults experience this monthly
              </text>
            </g>
          );
        })()}
      </svg>
    </SceneWrapper>
  );
}

// ─── Scene 5: Treatment ───────────────────────────────────────────────────────
function Particle({ frame, seed }) {
  const speed = 0.8 + seed * 0.9;
  const x = 80 + seed * 920;
  const startY = 1800 + (seed % 5) * 80;
  const y = startY - ((frame * speed * 4) % 2100);
  const size = 10 + seed * 18;
  const opacity = 0.08 + seed * 0.12;
  return (
    <circle cx={x} cy={y} r={size}
      fill={C.indigo} opacity={opacity}
    />
  );
}

const PILLARS = [
  { label: "Lifestyle", sub: "Smaller meals\nStay upright\nAvoid triggers", color: C.green, emoji: "🥗", delay: 10 },
  { label: "Medication", sub: "Antacids\nPPIs reduce acid\nH2 blockers", color: C.indigo, emoji: "💊", delay: 22 },
  { label: "Surgery", sub: "Tighten LES\nFundoplication\nLong-term fix", color: C.orange, emoji: "🔧", delay: 34 },
];

function Scene5({ frame }) {
  const particles = Array.from({ length: 13 }, (_, i) => ((i * 137.508) % 1));

  return (
    <SceneWrapper>
      {/* Particle background */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} viewBox="0 0 1080 1920">
        {particles.map((seed, i) => <Particle key={i} frame={frame} seed={seed} />)}
      </svg>

      <Headline text="How to close the gate again" frame={frame} y={SAFE_TOP + 40} fontSize={72} />
      <Body
        text="Three tiers of treatment — from daily habits to permanent surgical solutions."
        frame={frame} delay={15} y={SAFE_TOP + 240}
        color={C.muted}
      />

      {/* Pillars */}
      <div style={{
        position: "absolute", left: SAFE_SIDE, right: SAFE_SIDE,
        top: 620,
        display: "flex", gap: 30,
      }}>
        {PILLARS.map(({ label, sub, color, emoji, delay }) => {
          const f = Math.max(0, frame - delay);
          const sc = spring(f, { damping: 200, from: 0, to: 1 });
          const barW = interpolate(Math.max(0, frame - delay - 20), [0, 40], [0, 100]);

          return (
            <div key={label} style={{
              flex: 1,
              transform: `scaleY(${sc})`,
              transformOrigin: "bottom center",
              background: C.dim,
              border: `2px solid ${color}44`,
              borderRadius: 24,
              padding: "32px 20px 24px",
              display: "flex", flexDirection: "column", alignItems: "center",
              gap: 16,
            }}>
              <div style={{ fontSize: 56 }}>{emoji}</div>
              <div style={{
                fontSize: 36, fontWeight: 800, color,
                textAlign: "center", lineHeight: 1.2,
              }}>{label}</div>
              <div style={{
                background: `${color}22`, borderRadius: 8,
                overflow: "hidden", width: "100%", height: 8, marginTop: 4,
              }}>
                <div style={{
                  height: "100%", width: `${barW}%`,
                  background: color, borderRadius: 8,
                  transition: "width 0.05s",
                }} />
              </div>
              <div style={{
                fontSize: 28, fontWeight: 400, color: C.muted,
                textAlign: "center", lineHeight: 1.6,
                opacity: interpolate(Math.max(0, frame - delay - 15), [0, 20], [0, 1]),
              }}>
                {sub.split("\n").map((line, i) => <div key={i}>{line}</div>)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Final message */}
      {frame > 55 && (() => {
        const f5 = Math.max(0, frame - 55);
        const sc = spring(f5, { damping: 80, from: 0.8, to: 1 });
        const op = interpolate(f5, [0, 20], [0, 1]);
        return (
          <div style={{
            position: "absolute",
            bottom: SAFE_BOTTOM + 60,
            left: SAFE_SIDE, right: SAFE_SIDE,
            textAlign: "center",
            opacity: op, transform: `scale(${sc})`,
          }}>
            <div style={{
              fontSize: 56, fontWeight: 800, color: C.green,
              lineHeight: 1.2,
            }}>
              You're in control.
            </div>
            <div style={{
              fontSize: 34, fontWeight: 400, color: C.muted,
              marginTop: 16,
            }}>
              Acid reflux is manageable.
            </div>
          </div>
        );
      })()}
    </SceneWrapper>
  );
}

// ─── Scene Router ─────────────────────────────────────────────────────────────
function getScene(globalFrame) {
  const sceneIndex = Math.min(4, Math.floor(globalFrame / SCENE_FRAMES));
  const sceneFrame = globalFrame - sceneIndex * SCENE_FRAMES;
  return { sceneIndex, sceneFrame };
}

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5];
const SCENE_NAMES = ["Normal System", "Valve Fails", "Why It Burns", "Triggers", "Treatment"];

// ─── Main Player ──────────────────────────────────────────────────────────────
export default function AcidRefluxVideo() {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);
  const frameAccRef = useRef(0);

  useEffect(() => {
    if (!playing) {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    const tick = (ts) => {
      if (lastTimeRef.current == null) lastTimeRef.current = ts;
      const dt = ts - lastTimeRef.current;
      lastTimeRef.current = ts;
      frameAccRef.current += dt * (FPS / 1000);
      if (frameAccRef.current >= 1) {
        const advance = Math.floor(frameAccRef.current);
        frameAccRef.current -= advance;
        setFrame(f => {
          const next = f + advance;
          if (next >= TOTAL_FRAMES) { setPlaying(false); return TOTAL_FRAMES - 1; }
          return next;
        });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    lastTimeRef.current = null;
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]);

  const { sceneIndex, sceneFrame } = getScene(frame);
  const SceneComponent = SCENES[sceneIndex];

  // Transition opacity
  const sceneStartFrame = sceneIndex * SCENE_FRAMES;
  const relFrame = frame - sceneStartFrame;
  const fadeIn = interpolate(relFrame, [0, TRANSITION], [0, 1]);
  const fadeOut = sceneIndex < 4
    ? 1 - interpolate(relFrame, [SCENE_FRAMES - TRANSITION, SCENE_FRAMES], [0, 1])
    : 1;
  const opacity = Math.min(fadeIn, fadeOut);

  const scale = 1080 / W;

  return (
    <div style={{
      fontFamily: "'Inter', sans-serif",
      background: "#111",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "24px 16px",
      gap: 20,
    }}>
      {/* Title */}
      <div style={{ color: "#fff", fontSize: 22, fontWeight: 700 }}>
        🎬 How Acid Reflux Works
      </div>

      {/* Phone frame */}
      <div style={{
        width: Math.min(360, window.innerWidth - 32),
        aspectRatio: `${W}/${H}`,
        position: "relative",
        overflow: "hidden",
        borderRadius: 32,
        border: "3px solid #333",
        boxShadow: "0 0 60px #6366f133",
        background: "#0a0a0a",
      }}>
        <div style={{
          position: "absolute", inset: 0,
          transform: `scale(${Math.min(360, window.innerWidth - 32) / W})`,
          transformOrigin: "top left",
          width: W, height: H,
        }}>
          <SceneComponent frame={sceneFrame} opacity={opacity} />
        </div>

        {/* Safe zone guides (dev helper — remove for prod) */}
        <div style={{
          position: "absolute", inset: 0,
          border: "none",
          pointerEvents: "none",
        }} />
      </div>

      {/* Controls */}
      <div style={{
        display: "flex", flexDirection: "column", gap: 12,
        width: Math.min(360, window.innerWidth - 32),
      }}>
        {/* Scene tabs */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {SCENE_NAMES.map((name, i) => (
            <button key={i} onClick={() => { setFrame(i * SCENE_FRAMES); setPlaying(false); }}
              style={{
                flex: 1, minWidth: 60, padding: "6px 4px",
                background: sceneIndex === i ? "#6366f1" : "#1e1e2e",
                color: "#fff", border: "none", borderRadius: 10,
                fontSize: 11, fontWeight: 600, cursor: "pointer",
              }}>
              {i + 1}. {name}
            </button>
          ))}
        </div>

        {/* Scrubber */}
        <input type="range" min={0} max={TOTAL_FRAMES - 1} value={frame}
          onChange={e => { setFrame(Number(e.target.value)); setPlaying(false); }}
          style={{ width: "100%", accentColor: "#6366f1" }}
        />

        {/* Play / Pause */}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => { setFrame(0); setPlaying(true); }}
            style={{
              flex: 1, padding: "12px", borderRadius: 12,
              background: "#22c55e", color: "#fff", border: "none",
              fontSize: 16, fontWeight: 700, cursor: "pointer",
            }}>▶ Play from start</button>
          <button onClick={() => setPlaying(p => !p)}
            style={{
              flex: 1, padding: "12px", borderRadius: 12,
              background: playing ? "#ef4444" : "#6366f1",
              color: "#fff", border: "none",
              fontSize: 16, fontWeight: 700, cursor: "pointer",
            }}>
            {playing ? "⏸ Pause" : "▶ Resume"}
          </button>
        </div>

        {/* Frame info */}
        <div style={{
          textAlign: "center", fontSize: 13, color: "#666",
        }}>
          Scene {sceneIndex + 1}/5 — Frame {sceneFrame} — {(frame / FPS).toFixed(1)}s / 30s
        </div>
      </div>
    </div>
  );
}
