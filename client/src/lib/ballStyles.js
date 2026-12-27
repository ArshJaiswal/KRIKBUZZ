/**
 * Refined Floodlights ball badges.
 * Uses subtle tinted glass surfaces + crisp hairline borders + high-contrast text
 * instead of harsh candy-colored fills. Always pairs color with text labels.
 */
export function getBallBadgeClasses(ball) {
  const label = ball?.label || '';
  if (ball?.wicket || label === 'W') {
    return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/35';
  }
  if (ball?.runsBat === 6 || label === '6') {
    return 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35';
  }
  if (ball?.runsBat === 4 || label === '4') {
    return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35';
  }
  if (ball?.extraType) {
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35';
  }
  if ((ball?.runsBat || 0) === 0) {
    return 'bg-kb-cardAlt/80 text-kb-muted border-kb-border';
  }
  return 'bg-emerald-500/10 text-emerald-700 dark:text-slate-100 border-emerald-500/20 dark:border-white/15';
}

export function getBallHeadline(ball) {
  if (!ball) return '';
  if (ball.wicket) return 'WICKET';
  if (ball.extraType === 'wide') return 'WIDE';
  if (ball.extraType === 'noball') return 'NO BALL';
  if (ball.extraType === 'bye') return 'BYE';
  if (ball.extraType === 'legbye') return 'LEG BYE';
  if (ball.runsBat === 6) return 'SIX';
  if (ball.runsBat === 4) return 'FOUR';
  if (ball.runsBat === 0) return 'Dot';
  if (ball.runsBat === 1) return '1 run';
  return `${ball.runsBat} runs`;
}

export function getBallOverDisplay(ball) {
  if (!ball) return '0.0';
  return `${Math.max(0, ball.over - 1)}.${ball.ball}`;
}
