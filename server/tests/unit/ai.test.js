import { describe, it, expect } from 'vitest';
import { isCommentaryGrounded, buildTemplateCommentary } from '../../src/ai/commentary.js';
import { parseIntentFallback } from '../../src/ai/askMatch.js';

describe('AI guardrails', () => {
  it('rejects commentary that invents numbers not in the ball data', () => {
    expect(isCommentaryGrounded('FOUR! Driven cleanly past cover.', [4, 1, 2])).toBe(true);
    expect(isCommentaryGrounded('SIX! That brings up his 50!', [6, 3, 1])).toBe(false);
    expect(isCommentaryGrounded('Smashed for 4 runs to reach 142.', [4, 2, 1])).toBe(false);
  });

  it('produces grounded template commentary for wickets and boundaries', () => {
    const line = buildTemplateCommentary({
      batter: 'R. Sharma',
      bowler: 'J. Bumrah',
      runsBat: 6,
      extraType: null,
      extraRuns: 0,
      wicket: null,
    });
    expect(line).toContain('SIX');
    expect(line).toContain('R. Sharma');
  });

  it('classifies supported intents and refuses out-of-scope questions', () => {
    const players = ['R. Sharma', 'J. Bumrah', 'S. Gill'];
    expect(parseIntentFallback('Who is the top scorer?', players).intent).toBe('top_scorer');
    expect(parseIntentFallback('What is the run rate?', players).intent).toBe('run_rate');
    expect(parseIntentFallback('How many runs has Sharma scored?', players)).toMatchObject({
      intent: 'player_runs',
      player: 'R. Sharma',
    });
    expect(parseIntentFallback('Bumrah bowling figures?', players)).toMatchObject({
      intent: 'player_bowling',
      player: 'J. Bumrah',
    });
    expect(parseIntentFallback('What is the weather tomorrow?', players).intent).toBe('unknown');
    expect(parseIntentFallback('Who will win the match?', players).intent).toBe('unknown');
  });
});
