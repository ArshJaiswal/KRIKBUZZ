import { InningsSummary } from '../models/InningsSummary.js';
import { computeInningsScorecard } from '../engine/scorecard.js';
import { callLlm, isLlmConfigured } from './llm.js';

function buildTemplateSummary(team, stats) {
  const topBat = [...stats.batters].sort((a, b) => b.runs - a.runs)[0];
  const topBowl = [...stats.bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];
  const bestOver = [...stats.overPulse].sort((a, b) => b.runs - a.runs)[0];

  const highlights = [];
  if (topBat) {
    highlights.push(
      `${topBat.name} led the batting with ${topBat.runs} off ${topBat.balls} balls (${topBat.fours}×4, ${topBat.sixes}×6).`
    );
  }
  if (topBowl && topBowl.wickets > 0) {
    highlights.push(
      `${topBowl.name} returned ${topBowl.wickets}/${topBowl.runs} from ${topBowl.overs} overs.`
    );
  } else {
    highlights.push(
      `Clean batting effort with ${stats.fours} fours and ${stats.sixes} sixes struck overall.`
    );
  }
  if (bestOver) {
    highlights.push(`Momentum peaked in over ${bestOver.over} with ${bestOver.runs} runs.`);
  }

  return {
    summary: `${team} finished on ${stats.runs}/${stats.wickets} in ${stats.overs} overs (RR ${stats.runRate}).`,
    highlights: highlights.slice(0, 3),
    source: 'template',
  };
}

export async function generateInningsSummary({ matchId, cycle, innings, team, balls }) {
  const existing = await InningsSummary.findOne({ matchId, cycle, innings }).lean();
  if (existing) return existing;

  const stats = computeInningsScorecard(balls);
  const fallback = buildTemplateSummary(team, stats);

  let summary = fallback.summary;
  let highlights = fallback.highlights;
  let source = 'template';

  if (isLlmConfigured()) {
    const promptData = {
      team,
      runs: stats.runs,
      wickets: stats.wickets,
      overs: stats.overs,
      runRate: stats.runRate,
      fours: stats.fours,
      sixes: stats.sixes,
      topBatters: stats.batters.slice(0, 3),
      topBowlers: stats.bowlers.slice(0, 3),
    };

    const reply = await callLlm({
      system:
        'Return JSON ONLY: {"summary": "one sentence summary", "highlights": ["h1", "h2", "h3"]}. Use ONLY the exact numbers given in the input JSON. Exactly 3 highlights.',
      prompt: JSON.stringify(promptData),
      maxTokens: 180,
      temperature: 0.2,
      jsonMode: true,
    });

    if (reply) {
      try {
        const parsed = JSON.parse(reply);
        if (parsed.summary && Array.isArray(parsed.highlights) && parsed.highlights.length === 3) {
          summary = String(parsed.summary);
          highlights = parsed.highlights.map(String);
          source = 'llm';
        }
      } catch {
        // Keep template fallback
      }
    }
  }

  const doc = await InningsSummary.findOneAndUpdate(
    { matchId, cycle, innings },
    {
      $setOnInsert: {
        matchId,
        cycle,
        innings,
        team,
        runs: stats.runs,
        wickets: stats.wickets,
        overs: stats.overs,
        runRate: stats.runRate,
        summary,
        highlights,
        source,
      },
    },
    { new: true, upsert: true }
  ).lean();

  return doc;
}
