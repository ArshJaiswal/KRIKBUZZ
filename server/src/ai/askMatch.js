import { Ball } from '../models/Ball.js';
import { Match } from '../models/Match.js';
import { getFullScorecard, computeInningsScorecard } from '../engine/scorecard.js';
import { callLlm, isLlmConfigured } from './llm.js';

const SUPPORTED_INTENTS = [
  'score',
  'run_rate',
  'top_scorer',
  'top_wicket_taker',
  'player_runs',
  'player_bowling',
  'boundaries',
  'last_over',
  'last_wicket',
  'extras',
  'target',
  'unknown',
];

/**
 * Deterministic fallback intent parser so Ask the Match works accurately even without an LLM API key.
 */
export function parseIntentFallback(question, playerNames = []) {
  const q = String(question || '').toLowerCase().trim();
  if (!q) return { intent: 'unknown', player: null, innings: null };

  let innings = null;
  if (q.includes('first innings') || q.includes('1st innings') || q.includes('innings 1')) innings = 1;
  if (q.includes('second innings') || q.includes('2nd innings') || q.includes('innings 2')) innings = 2;

  // Match player name mentioned in question
  let matchedPlayer = null;
  for (const name of playerNames) {
    const last = name.split(' ').pop().toLowerCase();
    if (q.includes(name.toLowerCase()) || (last.length >= 3 && q.includes(last))) {
      matchedPlayer = name;
      break;
    }
  }

  // Questions outside match data (refuse politely)
  if (
    q.includes('weather') ||
    q.includes('forecast') ||
    q.includes('who will win') ||
    q.includes('predict') ||
    q.includes('tomorrow') ||
    q.includes('ticket') ||
    q.includes('stadium capacity') ||
    q.includes('salary') ||
    q.includes('wife') ||
    q.includes('age') ||
    q.includes('world cup') ||
    q.includes('career') ||
    q.includes('ipl 20')
  ) {
    return { intent: 'unknown', player: null, innings: null };
  }

  if (q.includes('last wicket') || q.includes('recent wicket') || q.includes('who got out')) {
    return { intent: 'last_wicket', player: null, innings };
  }
  if (q.includes('last over') || q.includes('previous over')) {
    return { intent: 'last_over', player: null, innings };
  }
  if (q.includes('top scorer') || q.includes('highest scorer') || q.includes('most runs') || q.includes('leading scorer')) {
    return { intent: 'top_scorer', player: null, innings };
  }
  if (q.includes('top wicket') || q.includes('most wickets') || q.includes('best bowler') || q.includes('leading wicket')) {
    return { intent: 'top_wicket_taker', player: null, innings };
  }
  if (matchedPlayer && (q.includes('wicket') || q.includes('bowl') || q.includes('figure') || q.includes('economy') || q.includes('spell'))) {
    return { intent: 'player_bowling', player: matchedPlayer, innings };
  }
  if (matchedPlayer && (q.includes('run') || q.includes('score') || q.includes('ball') || q.includes('stat') || q.includes('how many'))) {
    return { intent: 'player_runs', player: matchedPlayer, innings };
  }
  if (q.includes('boundar') || q.includes('six') || q.includes('four')) {
    return { intent: 'boundaries', player: matchedPlayer, innings };
  }
  if (q.includes('extra') || q.includes('wide') || q.includes('no ball') || q.includes('noball')) {
    return { intent: 'extras', player: null, innings };
  }
  if (q.includes('run rate') || q.includes('rr')) {
    return { intent: 'run_rate', player: null, innings };
  }
  if (q.includes('target') || q.includes('need to win') || q.includes('chase')) {
    return { intent: 'target', player: null, innings };
  }
  if (q.includes('score') || q.includes('what is the total') || q.includes('how many runs')) {
    return { intent: 'score', player: null, innings };
  }

  return { intent: 'unknown', player: null, innings: null };
}

async function classifyIntent(question, playerNames) {
  if (!isLlmConfigured()) {
    return parseIntentFallback(question, playerNames);
  }

  const reply = await callLlm({
    system: `Classify the cricket match question into JSON ONLY: {"intent": one of [${SUPPORTED_INTENTS.map((i) => `"${i}"`).join(', ')}], "player": string|null, "innings": 1|2|null}. Known players: ${playerNames.join(', ')}. Never answer the question yourself; return "unknown" for anything outside live ball-by-ball stats (like weather, predictions, career stats, or opinions).`,
    prompt: question,
    maxTokens: 60,
    temperature: 0,
    jsonMode: true,
  });

  if (!reply) {
    return parseIntentFallback(question, playerNames);
  }

  try {
    const parsed = JSON.parse(reply);
    if (!SUPPORTED_INTENTS.includes(parsed.intent)) {
      return parseIntentFallback(question, playerNames);
    }
    return {
      intent: parsed.intent,
      player: parsed.player || null,
      innings: parsed.innings === 1 || parsed.innings === 2 ? parsed.innings : null,
    };
  } catch {
    return parseIntentFallback(question, playerNames);
  }
}

/**
 * Answer "Ask the match" strictly from MongoDB stored balls.
 * The LLM NEVER calculates or writes queries — it only classifies the intent.
 */
export async function answerMatchQuestion(matchId, question) {
  const match = await Match.findById(matchId).lean();
  if (!match) {
    return {
      answer: "I couldn't find that match right now.",
      intent: 'unknown',
      grounded: false,
    };
  }

  const balls = await Ball.find({ matchId, cycle: match.cycle }).sort({ seq: 1 }).lean();
  if (balls.length === 0) {
    return {
      answer: 'The match has just started and no deliveries have been recorded yet.',
      intent: 'empty',
      grounded: true,
    };
  }

  const playerNames = Array.from(
    new Set(balls.flatMap((b) => [b.batter, b.bowler, b.wicket?.playerOut].filter(Boolean)))
  );

  const { intent, player, innings } = await classifyIntent(question, playerNames);
  const full = getFullScorecard(balls, match);
  const targetInn = innings === 1 ? full.innings1 : innings === 2 ? full.innings2 : full;
  const innLabel =
    innings === 1 ? `${full.innings1.team}` : innings === 2 ? `${full.innings2.team}` : full.battingTeam;

  // Combine both innings for match-wide leader queries when innings not specified
  const allBatters = [...full.innings1.batters, ...full.innings2.batters];
  const allBowlers = [...full.innings1.bowlers, ...full.innings2.bowlers];

  switch (intent) {
    case 'score': {
      return {
        intent,
        grounded: true,
        answer: `${innLabel} are ${targetInn.runs}/${targetInn.wickets} in ${targetInn.overs} overs (RR ${targetInn.runRate}).`,
      };
    }

    case 'run_rate': {
      return {
        intent,
        grounded: true,
        answer: `${innLabel}'s current run rate is ${targetInn.runRate} (${targetInn.runs} runs in ${targetInn.overs} overs).`,
      };
    }

    case 'top_scorer': {
      const pool = innings ? targetInn.batters : allBatters;
      const top = [...pool].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
      if (!top) {
        return { intent, grounded: true, answer: 'No batting figures are available yet.' };
      }
      const star = top.out ? '' : '*';
      return {
        intent,
        grounded: true,
        answer: `${top.name}${star} is the top scorer with ${top.runs} runs off ${top.balls} balls (${top.fours} fours, ${top.sixes} sixes).`,
      };
    }

    case 'top_wicket_taker': {
      const pool = innings ? targetInn.bowlers : allBowlers;
      const top = [...pool].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];
      if (!top || top.wickets === 0) {
        return { intent, grounded: true, answer: 'No bowler has taken a wicket yet in this cycle.' };
      }
      return {
        intent,
        grounded: true,
        answer: `${top.name} is the leading wicket-taker with ${top.wickets}/${top.runs} in ${top.overs} overs.`,
      };
    }

    case 'player_runs': {
      const found = allBatters.find(
        (b) => player && b.name.toLowerCase().includes(player.toLowerCase().split(' ').pop())
      );
      if (!found) {
        return {
          intent,
          grounded: true,
          answer: `I don't have batting figures for ${player || 'that player'} in the current match data.`,
        };
      }
      const status = found.out ? found.dismissal : 'not out';
      return {
        intent,
        grounded: true,
        answer: `${found.name}: ${found.runs} runs off ${found.balls} balls (${found.fours} fours, ${found.sixes} sixes, SR ${found.strikeRate}) — ${status}.`,
      };
    }

    case 'player_bowling': {
      const found = allBowlers.find(
        (b) => player && b.name.toLowerCase().includes(player.toLowerCase().split(' ').pop())
      );
      if (!found) {
        return {
          intent,
          grounded: true,
          answer: `I don't have bowling figures for ${player || 'that player'} in the current match data.`,
        };
      }
      return {
        intent,
        grounded: true,
        answer: `${found.name} bowling figures: ${found.wickets}/${found.runs} in ${found.overs} overs (economy ${found.economy}).`,
      };
    }

    case 'boundaries': {
      return {
        intent,
        grounded: true,
        answer: `${innLabel} have hit ${targetInn.fours} fours and ${targetInn.sixes} sixes (${targetInn.fours + targetInn.sixes} boundaries total).`,
      };
    }

    case 'extras': {
      const ex = targetInn.extras;
      return {
        intent,
        grounded: true,
        answer: `Extras for ${innLabel}: ${ex.total} (${ex.wide} wides, ${ex.noball} no-balls, ${ex.bye} byes, ${ex.legbye} leg-byes).`,
      };
    }

    case 'last_over': {
      const pulse = targetInn.overPulse || [];
      const last = pulse[pulse.length - 1];
      if (!last) {
        return { intent, grounded: true, answer: 'No over data is available yet.' };
      }
      const labels = last.balls.map((b) => b.label).join(' ');
      return {
        intent,
        grounded: true,
        answer: `Over ${last.over}: ${last.runs} run(s), ${last.wickets} wicket(s) [${labels}].`,
      };
    }

    case 'last_wicket': {
      const lw = targetInn.lastWicket || full.innings1.lastWicket;
      if (!lw) {
        return { intent, grounded: true, answer: 'No wickets have fallen yet in the current innings.' };
      }
      return {
        intent,
        grounded: true,
        answer: `Last wicket: ${lw.playerOut} (${lw.kind}) off ${lw.bowler} at ${lw.score} (over ${lw.over}).`,
      };
    }

    case 'target': {
      if (!match.target) {
        return {
          intent,
          grounded: true,
          answer: `First innings is still in progress. ${full.battingTeam} are ${full.runs}/${full.wickets} in ${full.overs} overs.`,
        };
      }
      const need = Math.max(0, match.target - full.innings2.runs);
      return {
        intent,
        grounded: true,
        answer: `${full.innings2.team} are chasing ${match.target} and need ${need} more run(s) (${full.innings2.runs}/${full.innings2.wickets} in ${full.innings2.overs} overs).`,
      };
    }

    default:
      return {
        intent: 'unknown',
        grounded: true,
        answer:
          "I can only answer questions from this match's stored ball-by-ball data — try asking about the score, run rate, top scorer, top wicket-taker, boundaries, extras, last over, or last wicket.",
      };
  }
}

export { computeInningsScorecard };
