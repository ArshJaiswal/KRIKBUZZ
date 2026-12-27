import { callLlm, isLlmConfigured } from './llm.js';

// Cache keyed by delivery signature so the looping scripted match calls the LLM at most once per unique delivery
const commentaryCache = new Map();

function buildCacheKey(ball) {
  return [
    ball.innings,
    ball.over,
    ball.ball,
    ball.batter,
    ball.bowler,
    ball.runsBat,
    ball.extraType || '',
    ball.extraRuns || 0,
    ball.wicket?.kind || '',
    ball.wicket?.playerOut || '',
  ].join('|');
}

/**
 * Guardrail: verify every number appearing in generated commentary exists in the ball input.
 * Prevents LLM hallucination of fake stats/scores.
 */
export function isCommentaryGrounded(text, allowedNumbers) {
  if (!text || typeof text !== 'string') return false;
  const matches = text.match(/\d+/g);
  if (!matches) return true;
  const allowedSet = new Set(allowedNumbers.map((n) => String(n)));
  for (const num of matches) {
    if (!allowedSet.has(num)) {
      return false;
    }
  }
  return true;
}

export function buildTemplateCommentary(ball) {
  const { batter, bowler, runsBat, extraType, extraRuns, wicket } = ball;

  if (wicket) {
    if (wicket.kind === 'bowled') {
      return `Bowled him! ${bowler} crashes through the gate to dismiss ${wicket.playerOut}.`;
    }
    if (wicket.kind === 'caught') {
      return wicket.fielder
        ? `Taken! ${wicket.playerOut} caught by ${wicket.fielder} off ${bowler}.`
        : `Caught and bowled! ${bowler} takes a sharp return catch to remove ${wicket.playerOut}.`;
    }
    if (wicket.kind === 'lbw') {
      return `Trapped in front! ${wicket.playerOut} given out lbw to ${bowler}.`;
    }
    if (wicket.kind === 'runout') {
      return wicket.fielder
        ? `Direct hit! ${wicket.playerOut} is run out by ${wicket.fielder}.`
        : `Mix-up in the middle and ${wicket.playerOut} is run out!`;
    }
    return `WICKET! ${wicket.playerOut} departs off ${bowler}.`;
  }

  if (extraType === 'wide') {
    return `Wide ball from ${bowler}, ${extraRuns} extra run added to the total.`;
  }
  if (extraType === 'noball') {
    return runsBat > 0
      ? `No ball! ${batter} still takes ${runsBat} off the bat, free hit coming up.`
      : `Overstepped! No ball called against ${bowler}.`;
  }
  if (extraType === 'bye') {
    return `Sneaks past the keeper, ${extraRuns} bye taken.`;
  }
  if (extraType === 'legbye') {
    return `Off the pads into the gap for ${extraRuns} leg bye.`;
  }

  if (runsBat === 6) {
    return `SIX! ${batter} launches ${bowler} cleanly over the ropes.`;
  }
  if (runsBat === 4) {
    return `FOUR! ${batter} drives ${bowler} crisply through the gap.`;
  }
  if (runsBat === 3) {
    return `Well placed by ${batter}, they sprint back for 3 runs.`;
  }
  if (runsBat === 2) {
    return `Worked into the deep by ${batter} for a quick couple.`;
  }
  if (runsBat === 1) {
    return `${batter} nudges ${bowler} into the gap for a single.`;
  }
  return `Dot ball — tight line from ${bowler}, defended solidly by ${batter}.`;
}

export async function generateBallCommentary(ball) {
  const key = buildCacheKey(ball);
  if (commentaryCache.has(key)) {
    return commentaryCache.get(key);
  }

  const template = buildTemplateCommentary(ball);
  if (!isLlmConfigured()) {
    commentaryCache.set(key, template);
    return template;
  }

  const inputData = {
    over: ball.over,
    ball: ball.ball,
    batter: ball.batter,
    bowler: ball.bowler,
    runsBat: ball.runsBat,
    extraType: ball.extraType,
    extraRuns: ball.extraRuns,
    wicket: ball.wicket,
  };

  const allowedNumbers = [
    ball.over,
    ball.over - 1,
    ball.ball,
    ball.runsBat,
    ball.extraRuns,
    (ball.runsBat || 0) + (ball.extraRuns || 0),
  ];

  const reply = await callLlm({
    system:
      'You are an energetic cricket commentator. Write ONE short, punchy line (max 18 words) using ONLY the delivery JSON provided. Do NOT invent any scores, career stats, strike rates, or numbers not in the input.',
    prompt: JSON.stringify(inputData),
    maxTokens: 45,
    temperature: 0.4,
  });

  if (reply && isCommentaryGrounded(reply, allowedNumbers)) {
    const cleaned = reply.replace(/^["']|["']$/g, '').trim();
    commentaryCache.set(key, cleaned);
    return cleaned;
  }

  commentaryCache.set(key, template);
  return template;
}
