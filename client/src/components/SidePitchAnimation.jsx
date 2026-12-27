import React, { useMemo } from 'react';

const SHOT_TYPES = [
  { name: 'Cover Drive', angle: -52, dist: 58, bounceX: 78, bounceY: 162 },
  { name: 'Straight Drive', angle: -86, dist: 62, bounceX: 90, bounceY: 158 },
  { name: 'Pull Shot', angle: 28, dist: 56, bounceX: 96, bounceY: 146 },
  { name: 'On Drive', angle: -116, dist: 54, bounceX: 94, bounceY: 164 },
  { name: 'Late Cut', angle: 148, dist: 48, bounceX: 76, bounceY: 152 },
  { name: 'Lofted Sweep', angle: 64, dist: 60, bounceX: 88, bounceY: 156 },
];

const FIELD_ZONES = [
  { label: 'STRAIGHT', angle: -90 },
  { label: 'COVER', angle: -30 },
  { label: 'POINT', angle: 25 },
  { label: 'THIRD', angle: 70 },
  { label: 'FINE LEG', angle: 118 },
  { label: 'SQUARE', angle: 160 },
  { label: 'MID WKT', angle: 205 },
  { label: 'LONG ON', angle: 245 },
];

function pickShotMeta(ball) {
  if (!ball) {
    return {
      name: 'Ready',
      color: '#10B981',
      badge: 'LIVE',
      pathEnd: { x: 145, y: 120 },
      bounce: { x: 86, y: 158 },
      isWicket: false,
      isBoundary: false,
      distance: 1,
    };
  }

  const seed = Math.abs((ball.seq || 1) * 37 + (ball.runsBat || 0) * 13);
  const template = SHOT_TYPES[seed % SHOT_TYPES.length];

  if (ball.wicket) {
    return {
      name:
        ball.wicket.kind === 'bowled'
          ? 'Clean Bowled!'
          : ball.wicket.kind === 'lbw'
            ? 'LBW!'
            : 'Caught!',
      color: '#EF4444',
      badge: 'WICKET',
      pathEnd: { x: 90, y: 212 },
      bounce: { x: 88, y: 142 },
      isWicket: true,
      isBoundary: false,
      distance: 0.9,
    };
  }

  if (ball.runsBat === 6) {
    return {
      name: `Lofted ${template.name}`,
      color: '#7C3AED',
      badge: 'SIX!',
      pathEnd: {
        x: Math.round(90 + Math.cos((template.angle * Math.PI) / 180) * 78),
        y: Math.round(188 + Math.sin((template.angle * Math.PI) / 180) * 78),
      },
      bounce: { x: template.bounceX, y: template.bounceY },
      isWicket: false,
      isBoundary: true,
      distance: 1.25,
    };
  }

  if (ball.runsBat === 4) {
    return {
      name: template.name,
      color: '#0284C7',
      badge: 'FOUR!',
      pathEnd: {
        x: Math.round(90 + Math.cos((template.angle * Math.PI) / 180) * 68),
        y: Math.round(188 + Math.sin((template.angle * Math.PI) / 180) * 68),
      },
      bounce: { x: template.bounceX, y: template.bounceY },
      isWicket: false,
      isBoundary: true,
      distance: 1.05,
    };
  }

  if (ball.runsBat === 0 && !ball.extraType) {
    return {
      name: 'Solid Defense',
      color: '#64748B',
      badge: 'DOT',
      pathEnd: { x: 92, y: 168 },
      bounce: { x: 87, y: 150 },
      isWicket: false,
      isBoundary: false,
      distance: 0.35,
    };
  }

  if (ball.extraType) {
    return {
      name:
        ball.extraType === 'wide'
          ? 'Wide Ball'
          : ball.extraType === 'noball'
            ? 'No Ball!'
            : 'Extras',
      color: '#D97706',
      badge: ball.label || 'EXTRA',
      pathEnd: { x: 132, y: 204 },
      bounce: { x: 112, y: 146 },
      isWicket: false,
      isBoundary: false,
      distance: 0.65,
    };
  }

  return {
    name: template.name,
    color: '#059669',
    badge: `${ball.runsBat} RUN${ball.runsBat > 1 ? 'S' : ''}`,
    pathEnd: {
      x: Math.round(90 + Math.cos((template.angle * Math.PI) / 180) * 44),
      y: Math.round(188 + Math.sin((template.angle * Math.PI) / 180) * 44),
    },
    bounce: { x: template.bounceX, y: template.bounceY },
    isWicket: false,
    isBoundary: false,
    distance: 0.72,
  };
}

/**
 * Left Side: Full-height Live Delivery & Shot Strip
 */
export function LeftPitchAnimation({ ball }) {
  const shot = useMemo(() => pickShotMeta(ball), [ball]);
  const seqKey = ball?.seq ?? 0;

  return (
    <aside
      aria-hidden="true"
      className="flex flex-col items-center pointer-events-none select-none w-full"
    >
      <div className="w-full h-[calc(100vh-96px)] min-h-[520px] max-h-[820px] flex flex-col justify-between rounded-2xl border border-kb-border bg-kb-card p-4 shadow-sm">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.1em] text-kb-muted">
          <span>Live Pitch</span>
          <span
            style={{ color: shot.color }}
            className="rounded-full px-2 py-0.5 text-[10px] font-bold bg-kb-cardAlt"
          >
            {shot.badge}
          </span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center py-3">
          <svg
            key={seqKey}
            viewBox="0 0 180 240"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full max-h-[520px]"
          >
            {/* Outfield grass oval */}
            <rect
              x="4"
              y="4"
              width="172"
              height="232"
              rx="16"
              className="fill-emerald-500/[0.07] dark:fill-emerald-500/[0.08]"
              stroke="rgba(16,185,129,0.2)"
              strokeWidth="1"
            />

            {/* Pitch strip */}
            <rect
              x="66"
              y="34"
              width="48"
              height="174"
              rx="4"
              className="fill-amber-200/45 dark:fill-amber-100/[0.08]"
              stroke="rgba(180,83,9,0.18)"
              strokeWidth="1"
            />

            {/* Bowler crease */}
            <line x1="60" y1="54" x2="120" y2="54" stroke="rgba(100,116,139,0.45)" strokeWidth="1.2" />
            <g stroke="rgba(100,116,139,0.65)" strokeWidth="1.6">
              <line x1="85" y1="40" x2="85" y2="48" />
              <line x1="90" y1="40" x2="90" y2="48" />
              <line x1="95" y1="40" x2="95" y2="48" />
            </g>

            {/* Batter crease */}
            <line x1="60" y1="184" x2="120" y2="184" stroke="rgba(100,116,139,0.45)" strokeWidth="1.2" />
            <g stroke={shot.isWicket ? '#EF4444' : 'rgba(100,116,139,0.65)'} strokeWidth="1.8">
              <line x1="85" y1="196" x2="85" y2="206" className={shot.isWicket ? 'pitch-stump-shake' : ''} />
              <line x1="90" y1="196" x2="90" y2="206" className={shot.isWicket ? 'pitch-stump-shake' : ''} />
              <line x1="95" y1="196" x2="95" y2="206" className={shot.isWicket ? 'pitch-stump-shake' : ''} />
            </g>

            {/* Bowler marker */}
            <circle cx="90" cy="48" r="5" fill="#0F1D32" className="dark:fill-slate-100" />
            <circle cx="90" cy="48" r="8" fill="none" stroke="#10B981" strokeWidth="1.5" className="pitch-release-ring" />

            {/* Delivery path */}
            <path
              d={`M 90 50 Q 88 100 ${shot.bounce.x} ${shot.bounce.y} L 90 186`}
              fill="none"
              stroke="#EF4444"
              strokeWidth="2"
              strokeDasharray="4 4"
              className="pitch-delivery-line"
            />

            {/* Bounce spot */}
            <circle cx={shot.bounce.x} cy={shot.bounce.y} r="4" fill={shot.color} className="pitch-bounce-dot" />
            <circle cx={shot.bounce.x} cy={shot.bounce.y} r="8" fill="none" stroke={shot.color} strokeWidth="1.5" className="pitch-bounce-ring" />

            {/* Shot trail */}
            <path
              d={`M 90 186 Q ${(90 + shot.pathEnd.x) / 2} ${(186 + shot.pathEnd.y) / 2 - 12} ${shot.pathEnd.x} ${shot.pathEnd.y}`}
              fill="none"
              stroke={shot.color}
              strokeWidth={shot.isBoundary ? '2.8' : '2'}
              strokeLinecap="round"
              className="pitch-shot-trail"
            />

            {/* Batter dot + bat swing */}
            <circle cx="90" cy="188" r="5" fill="#F59E0B" />
            <line
              x1="90"
              y1="188"
              x2="76"
              y2="176"
              stroke="#F59E0B"
              strokeWidth="3"
              strokeLinecap="round"
              style={{ transformOrigin: '90px 188px' }}
              className="pitch-bat-sweep"
            />

            {/* Traveling cricket ball */}
            <circle r="4.2" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1" className="pitch-travel-ball">
              <animateMotion
                dur="1.75s"
                repeatCount="1"
                fill="freeze"
                path={`M 90 50 L ${shot.bounce.x} ${shot.bounce.y} L 90 186 L ${shot.pathEnd.x} ${shot.pathEnd.y}`}
              />
            </circle>
          </svg>
        </div>

        <div className="border-t border-kb-border pt-3 text-center space-y-1">
          <div className="text-xs font-bold text-kb-text truncate">{shot.name}</div>
          <div className="text-[11px] text-kb-muted truncate">
            {ball ? `${ball.bowler} → ${ball.batter}` : 'Awaiting delivery'}
          </div>
          {ball && (
            <div className="pt-1 text-[10px] font-medium text-kb-muted tabular-nums">
              Over {Math.max(0, ball.over - 1)}.{ball.ball}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

/**
 * Right Side: Advanced Hawkeye-style Wagon Wheel & Shot Zone Radar
 * - Displays exact live innings totals (fours, sixes, wickets) from `scorecard`.
 * - Plots only deliveries from the current live innings with 8 field zones,
 *   curved dashed arcs for SIXES, sharp rope rays for FOURS, and live callout chip.
 */
export function RightWagonWheel({ balls = [], scorecard = null }) {
  const activeInnings = scorecard?.innings || balls[0]?.innings || 1;
  const activeCycle = scorecard?.cycle || balls[0]?.cycle || 1;

  const inningsBalls = useMemo(
    () =>
      balls.filter(
        (b) =>
          (b.innings === activeInnings || !b.innings) &&
          (b.cycle === activeCycle || !b.cycle)
      ),
    [balls, activeInnings, activeCycle]
  );

  const latest = inningsBalls[0] || null;
  const latestShot = useMemo(() => pickShotMeta(latest), [latest]);

  const plotted = useMemo(() => {
    return inningsBalls.slice(0, 24).map((b, idx) => {
      const s = pickShotMeta(b);
      const isLatest = idx === 0;
      const dx = s.pathEnd.x - 90;
      const dy = s.pathEnd.y - 186;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;

      let radius = 38;
      if (b.runsBat === 6) radius = 78;
      else if (b.runsBat === 4) radius = 68;
      else if (b.runsBat >= 2) radius = 48;
      else if (b.runsBat === 1) radius = 34;
      else if (b.wicket) radius = 28;
      else radius = 14;

      const tx = 90 + ux * radius;
      const ty = 112 + uy * radius;
      const cx = (90 + tx) / 2 - uy * (b.runsBat === 6 ? 14 : b.runsBat === 4 ? 5 : 2);
      const cy = (112 + ty) / 2 + ux * (b.runsBat === 6 ? 14 : b.runsBat === 4 ? 5 : 2);

      return {
        seq: b.seq,
        runsBat: b.runsBat || 0,
        wicket: Boolean(b.wicket),
        isLatest,
        tx,
        ty,
        cx,
        cy,
        ...s,
      };
    });
  }, [inningsBalls]);

  // Exact live innings totals directly from scorecard
  const foursCount = scorecard?.fours ?? inningsBalls.filter((b) => b.runsBat === 4).length;
  const sixesCount = scorecard?.sixes ?? inningsBalls.filter((b) => b.runsBat === 6).length;
  const wicketsCount = scorecard?.wickets ?? inningsBalls.filter((b) => b.wicket).length;

  return (
    <aside
      aria-hidden="true"
      className="flex flex-col items-center pointer-events-none select-none w-full"
    >
      <div className="w-full h-[calc(100vh-96px)] min-h-[520px] max-h-[820px] flex flex-col justify-between rounded-2xl border border-kb-border bg-kb-card p-4 shadow-sm">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.1em] text-kb-muted">
          <span>Wagon Wheel</span>
          <span className="tabular-nums rounded-full bg-kb-cardAlt px-2 py-0.5 font-bold">
            Inn {activeInnings}
          </span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center py-2">
          <svg
            viewBox="0 0 180 226"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full max-h-[500px]"
          >
            {/* Outer outfield boundary */}
            <circle
              cx="90"
              cy="112"
              r="70"
              className="fill-emerald-500/[0.06] dark:fill-emerald-500/[0.08]"
              stroke="rgba(16,185,129,0.34)"
              strokeWidth="1.5"
            />
            {/* 30-yard circle */}
            <circle
              cx="90"
              cy="112"
              r="38"
              fill="none"
              stroke="rgba(100,116,139,0.28)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />

            {/* 8 field sector lines & labels */}
            {FIELD_ZONES.map((z) => {
              const rad = (z.angle * Math.PI) / 180;
              const x2 = 90 + Math.cos(rad) * 70;
              const y2 = 112 + Math.sin(rad) * 70;
              const lx = 90 + Math.cos(rad) * 82;
              const ly = 112 + Math.sin(rad) * 82;
              return (
                <g key={z.label}>
                  <line
                    x1="90"
                    y1="112"
                    x2={x2}
                    y2={y2}
                    stroke="rgba(100,116,139,0.12)"
                    strokeWidth="0.75"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="5.2"
                    fontWeight="600"
                    fill="rgba(100,116,139,0.65)"
                    letterSpacing="0.04em"
                  >
                    {z.label}
                  </text>
                </g>
              );
            })}

            {/* Center pitch */}
            <rect
              x="85"
              y="96"
              width="10"
              height="32"
              rx="2"
              className="fill-amber-200/65 dark:fill-amber-100/[0.14]"
              stroke="rgba(180,83,9,0.2)"
              strokeWidth="0.6"
            />

            {/* Historical live-innings shot arcs */}
            {plotted
              .slice(1)
              .reverse()
              .map((s) => (
                <g key={s.seq} opacity={s.isBoundary ? '0.65' : '0.35'}>
                  <path
                    d={`M 90 112 Q ${s.cx} ${s.cy} ${s.tx} ${s.ty}`}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.runsBat === 6 ? '1.8' : s.runsBat === 4 ? '1.6' : '1.1'}
                    strokeDasharray={s.runsBat === 6 ? '3 2' : undefined}
                    strokeLinecap="round"
                  />
                  <circle cx={s.tx} cy={s.ty} r={s.isBoundary ? '2.4' : '1.8'} fill={s.color} />
                </g>
              ))}

            {/* Active live shot arc with callout chip */}
            {plotted[0] && (() => {
              const s = plotted[0];
              return (
                <g key={`active-${s.seq}`}>
                  <path
                    d={`M 90 112 Q ${s.cx} ${s.cy} ${s.tx} ${s.ty}`}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.8"
                    strokeDasharray={s.runsBat === 6 ? '4 2.5' : undefined}
                    strokeLinecap="round"
                    className="pitch-shot-trail"
                  />
                  <circle
                    cx={s.tx}
                    cy={s.ty}
                    r="10"
                    fill="none"
                    stroke={s.color}
                    strokeWidth="1.5"
                    className="pitch-bounce-ring"
                  />
                  <circle cx={s.tx} cy={s.ty} r="5.8" fill={s.color} stroke="#FFFFFF" strokeWidth="1" />
                  <text
                    x={s.tx}
                    y={s.ty + 0.5}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="5.5"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {s.wicket ? 'W' : s.runsBat}
                  </text>
                </g>
              );
            })()}

            {/* Center batter crease pin */}
            <circle cx="90" cy="112" r="3" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="0.8" />
          </svg>
        </div>

        {/* Exact live innings totals + active shot callout */}
        <div className="border-t border-kb-border pt-3 space-y-2">
          {latest && (
            <div className="text-center pb-0.5 truncate">
              <span className="text-[11px] font-bold text-kb-text">{latestShot.name}</span>
              <span className="text-[10px] font-semibold ml-1.5" style={{ color: latestShot.color }}>
                {latestShot.badge}
              </span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
            <div className="rounded-lg bg-kb-cardAlt py-1.5">
              <div className="text-xs font-bold text-sky-600 dark:text-sky-400">
                {foursCount}
              </div>
              <div className="text-[9px] uppercase tracking-wider text-kb-muted">Fours</div>
            </div>
            <div className="rounded-lg bg-kb-cardAlt py-1.5">
              <div className="text-xs font-bold text-violet-600 dark:text-violet-400">
                {sixesCount}
              </div>
              <div className="text-[9px] uppercase tracking-wider text-kb-muted">Sixes</div>
            </div>
            <div className="rounded-lg bg-kb-cardAlt py-1.5">
              <div className="text-xs font-bold text-red-500">
                {wicketsCount}
              </div>
              <div className="text-[9px] uppercase tracking-wider text-kb-muted">Wkts</div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 text-[10px] text-kb-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-600" /> 4
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-600" /> 6
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> 1–3
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> W
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
