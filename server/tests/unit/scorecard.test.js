import { describe, it, expect } from 'vitest';
import {
  isLegalDelivery,
  formatOvers,
  computeRunRate,
  getBowlerRuns,
  isBowlerWicket,
  computeInningsScorecard,
} from '../../src/engine/scorecard.js';

describe('Scorecard rules', () => {
  it('treats wides and no-balls as NOT legal deliveries', () => {
    expect(isLegalDelivery(null)).toBe(true);
    expect(isLegalDelivery('bye')).toBe(true);
    expect(isLegalDelivery('legbye')).toBe(true);
    expect(isLegalDelivery('wide')).toBe(false);
    expect(isLegalDelivery('noball')).toBe(false);
  });

  it('formats overs correctly from legal ball count', () => {
    expect(formatOvers(0)).toBe('0.0');
    expect(formatOvers(5)).toBe('0.5');
    expect(formatOvers(6)).toBe('1.0');
    expect(formatOvers(98)).toBe('16.2');
  });

  it('returns 0 run rate when no legal balls exist', () => {
    expect(computeRunRate(0, 0)).toBe(0);
    expect(computeRunRate(5, 0)).toBe(0);
    expect(computeRunRate(12, 6)).toBe(12);
    expect(computeRunRate(142, 98)).toBe(8.69);
  });

  it('does not charge byes or leg-byes to the bowler', () => {
    expect(getBowlerRuns({ runsBat: 4, extraType: null, extraRuns: 0 })).toBe(4);
    expect(getBowlerRuns({ runsBat: 0, extraType: 'wide', extraRuns: 1 })).toBe(1);
    expect(getBowlerRuns({ runsBat: 2, extraType: 'noball', extraRuns: 1 })).toBe(3);
    expect(getBowlerRuns({ runsBat: 0, extraType: 'bye', extraRuns: 4 })).toBe(0);
    expect(getBowlerRuns({ runsBat: 0, extraType: 'legbye', extraRuns: 1 })).toBe(0);
  });

  it('does not credit run-outs to the bowler', () => {
    expect(isBowlerWicket({ wicket: { kind: 'bowled', playerOut: 'A' } })).toBe(true);
    expect(isBowlerWicket({ wicket: { kind: 'caught', playerOut: 'A' } })).toBe(true);
    expect(isBowlerWicket({ wicket: { kind: 'lbw', playerOut: 'A' } })).toBe(true);
    expect(isBowlerWicket({ wicket: { kind: 'runout', playerOut: 'A' } })).toBe(false);
    expect(isBowlerWicket({ wicket: null })).toBe(false);
  });

  it('computes complete innings scorecard accurately with extras and run-out', () => {
    const balls = [
      { seq: 1, over: 1, ball: 1, isLegal: true, batter: 'A', bowler: 'X', runsBat: 4, extraType: null, extraRuns: 0, wicket: null },
      { seq: 2, over: 1, ball: 2, isLegal: false, batter: 'A', bowler: 'X', runsBat: 0, extraType: 'wide', extraRuns: 1, wicket: null },
      { seq: 3, over: 1, ball: 2, isLegal: true, batter: 'A', bowler: 'X', runsBat: 0, extraType: 'legbye', extraRuns: 2, wicket: null },
      { seq: 4, over: 1, ball: 3, isLegal: true, batter: 'A', bowler: 'X', runsBat: 0, extraType: null, extraRuns: 0, wicket: { kind: 'runout', playerOut: 'A', fielder: 'F' } },
      { seq: 5, over: 1, ball: 4, isLegal: true, batter: 'B', bowler: 'X', runsBat: 6, extraType: null, extraRuns: 0, wicket: null },
    ];

    const sc = computeInningsScorecard(balls);
    expect(sc.runs).toBe(13); // 4 + 1 + 2 + 0 + 6
    expect(sc.wickets).toBe(1);
    expect(sc.legalBalls).toBe(4); // wide excluded
    expect(sc.overs).toBe('0.4');
    expect(sc.fours).toBe(1);
    expect(sc.sixes).toBe(1);
    expect(sc.extras.total).toBe(3);
    expect(sc.extras.wide).toBe(1);
    expect(sc.extras.legbye).toBe(2);

    // Bowler X: charged 4 (bat) + 1 (wide) + 6 (bat) = 11, NOT the 2 legbyes, 0 wickets (runout)
    const bowlerX = sc.bowlers.find((b) => b.name === 'X');
    expect(bowlerX.runs).toBe(11);
    expect(bowlerX.wickets).toBe(0);
    expect(bowlerX.overs).toBe('0.4');

    // Batter A: wide doesn't count as ball faced -> 3 balls faced (4, lb, out)
    const batterA = sc.batters.find((b) => b.name === 'A');
    expect(batterA.runs).toBe(4);
    expect(batterA.balls).toBe(3);
    expect(batterA.out).toBe(true);
  });
});
