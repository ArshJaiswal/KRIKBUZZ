/**
 * Pure cricket scorecard calculations.
 * Rules enforced:
 * - Wides and no-balls are NOT legal balls.
 * - Overs formatted as `${floor(legal / 6)}.${legal % 6}`.
 * - Run rate is `(runs * 6) / legal`, 0 when legal === 0.
 * - Byes and leg-byes are NOT charged to bowler runs.
 * - Run-outs are NOT credited to bowler wickets.
 */

export function isLegalDelivery(extraType) {
  return extraType !== 'wide' && extraType !== 'noball';
}

export function formatOvers(legalBalls) {
  const safe = Math.max(0, Math.floor(legalBalls));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

export function computeRunRate(runs, legalBalls) {
  if (!legalBalls || legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export function getBallLabel(ball) {
  if (ball.wicket) return 'W';
  if (ball.extraType === 'wide') {
    return ball.extraRuns > 1 ? `${ball.extraRuns}WD` : 'WD';
  }
  if (ball.extraType === 'noball') {
    const total = (ball.runsBat || 0) + (ball.extraRuns || 0);
    return total > 1 ? `${total}NB` : 'NB';
  }
  if (ball.extraType === 'bye') return `${ball.extraRuns || 1}B`;
  if (ball.extraType === 'legbye') return `${ball.extraRuns || 1}LB`;
  return String(ball.runsBat ?? 0);
}

export function getBallTotalRuns(ball) {
  return (ball.runsBat || 0) + (ball.extraRuns || 0);
}

export function getBowlerRuns(ball) {
  // Byes and leg-byes are NOT charged to the bowler
  if (ball.extraType === 'bye' || ball.extraType === 'legbye') return 0;
  return (ball.runsBat || 0) + (ball.extraRuns || 0);
}

export function isBowlerWicket(ball) {
  if (!ball.wicket) return false;
  return ball.wicket.kind !== 'runout';
}

export function computeInningsScorecard(balls = []) {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let fours = 0;
  let sixes = 0;
  let extras = { total: 0, wide: 0, noball: 0, bye: 0, legbye: 0 };

  const battersMap = new Map();
  const bowlersMap = new Map();
  const overMap = new Map();
  let lastWicket = null;

  for (const b of balls) {
    const totalRuns = getBallTotalRuns(b);
    const legal = b.isLegal !== undefined ? b.isLegal : isLegalDelivery(b.extraType);

    runs += totalRuns;
    if (legal) legalBalls += 1;
    if (b.runsBat === 4) fours += 1;
    if (b.runsBat === 6) sixes += 1;

    if (b.extraType && b.extraRuns > 0) {
      extras.total += b.extraRuns;
      if (extras[b.extraType] !== undefined) {
        extras[b.extraType] += b.extraRuns;
      }
    }

    // Batter stats
    if (!battersMap.has(b.batter)) {
      battersMap.set(b.batter, {
        name: b.batter,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        out: false,
        dismissal: 'not out',
      });
    }
    const batter = battersMap.get(b.batter);
    batter.runs += b.runsBat || 0;
    // Wides do not count as a ball faced by the batter; no-balls do
    if (b.extraType !== 'wide') {
      batter.balls += 1;
    }
    if (b.runsBat === 4) batter.fours += 1;
    if (b.runsBat === 6) batter.sixes += 1;

    // Bowler stats
    if (!bowlersMap.has(b.bowler)) {
      bowlersMap.set(b.bowler, {
        name: b.bowler,
        runs: 0,
        legalBalls: 0,
        wickets: 0,
        wides: 0,
        noballs: 0,
      });
    }
    const bowler = bowlersMap.get(b.bowler);
    bowler.runs += getBowlerRuns(b);
    if (legal) bowler.legalBalls += 1;
    if (b.extraType === 'wide') bowler.wides += 1;
    if (b.extraType === 'noball') bowler.noballs += 1;

    // Wicket handling
    if (b.wicket) {
      wickets += 1;
      const outName = b.wicket.playerOut || b.batter;
      if (!battersMap.has(outName)) {
        battersMap.set(outName, {
          name: outName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          out: false,
          dismissal: 'not out',
        });
      }
      const outBatter = battersMap.get(outName);
      outBatter.out = true;
      outBatter.dismissal = formatDismissal(b.wicket, b.bowler);
      if (isBowlerWicket(b)) {
        bowler.wickets += 1;
      }
      lastWicket = {
        over: `${b.over - 1}.${b.ball}`,
        playerOut: outName,
        kind: b.wicket.kind,
        bowler: b.bowler,
        fielder: b.wicket.fielder || null,
        score: `${runs}/${wickets}`,
      };
    }

    // Over-by-over pulse
    if (!overMap.has(b.over)) {
      overMap.set(b.over, {
        over: b.over,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        balls: [],
      });
    }
    const ov = overMap.get(b.over);
    ov.runs += totalRuns;
    if (b.wicket) ov.wickets += 1;
    if (legal) ov.legalBalls += 1;
    ov.balls.push({
      seq: b.seq,
      over: b.over,
      ball: b.ball,
      label: b.label || getBallLabel(b),
      runs: totalRuns,
      runsBat: b.runsBat || 0,
      extraType: b.extraType || null,
      wicket: !!b.wicket,
      commentary: b.commentary || '',
    });
  }

  const batters = Array.from(battersMap.values()).map((bat) => ({
    ...bat,
    strikeRate: bat.balls > 0 ? Number(((bat.runs * 100) / bat.balls).toFixed(1)) : 0,
  }));

  const bowlers = Array.from(bowlersMap.values()).map((bowl) => ({
    ...bowl,
    overs: formatOvers(bowl.legalBalls),
    economy: computeRunRate(bowl.runs, bowl.legalBalls),
  }));

  const overPulse = Array.from(overMap.values())
    .sort((a, b) => a.over - b.over)
    .map((ov) => ({
      ...ov,
      complete: ov.legalBalls >= 6,
    }));

  const currentOverEntry = overPulse[overPulse.length - 1] || null;
  const thisOverBalls = currentOverEntry ? currentOverEntry.balls : [];

  return {
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: computeRunRate(runs, legalBalls),
    fours,
    sixes,
    extras,
    batters,
    bowlers,
    overPulse,
    thisOverBalls,
    currentOverNumber: currentOverEntry ? currentOverEntry.over : 0,
    lastWicket,
  };
}

function formatDismissal(wicket, bowler) {
  switch (wicket.kind) {
    case 'bowled':
      return `b ${bowler}`;
    case 'caught':
      return wicket.fielder ? `c ${wicket.fielder} b ${bowler}` : `c & b ${bowler}`;
    case 'lbw':
      return `lbw b ${bowler}`;
    case 'stumped':
      return wicket.fielder ? `st ${wicket.fielder} b ${bowler}` : `st b ${bowler}`;
    case 'runout':
      return wicket.fielder ? `run out (${wicket.fielder})` : 'run out';
    case 'hitwicket':
      return `hit wicket b ${bowler}`;
    default:
      return wicket.kind;
  }
}

export function getFullScorecard(balls, match) {
  const innings1Balls = balls.filter((b) => b.innings === 1);
  const innings2Balls = balls.filter((b) => b.innings === 2);

  const innings1 = computeInningsScorecard(innings1Balls);
  const innings2 = computeInningsScorecard(innings2Balls);

  const activeInnings = match.innings === 2 ? innings2 : innings1;
  const team1 = match.teams?.[0]?.name || 'Punjab Panthers';
  const team2 = match.teams?.[1]?.name || 'Mumbai Mavericks';

  return {
    innings: match.innings,
    cycle: match.cycle,
    battingTeam: match.battingTeam || (match.innings === 1 ? team1 : team2),
    bowlingTeam: match.bowlingTeam || (match.innings === 1 ? team2 : team1),
    target: match.target || null,
    runs: activeInnings.runs,
    wickets: activeInnings.wickets,
    legalBalls: activeInnings.legalBalls,
    overs: activeInnings.overs,
    runRate: activeInnings.runRate,
    fours: activeInnings.fours,
    sixes: activeInnings.sixes,
    extras: activeInnings.extras,
    batters: activeInnings.batters,
    bowlers: activeInnings.bowlers,
    overPulse: activeInnings.overPulse,
    thisOverBalls: activeInnings.thisOverBalls,
    lastWicket: activeInnings.lastWicket,
    innings1: {
      team: team1,
      ...innings1,
    },
    innings2: {
      team: team2,
      ...innings2,
    },
  };
}
