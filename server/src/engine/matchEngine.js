import { config } from '../config.js';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { DEMO_SCRIPT, OVERS_PER_INNINGS } from './script.js';
import { getBallLabel, getFullScorecard, computeInningsScorecard } from './scorecard.js';
import { scorePredictionsForOver, getLeaderboard, getPredictionSplits } from '../services/predictions.js';
import { generateBallCommentary } from '../ai/commentary.js';
import { generateInningsSummary } from '../ai/summary.js';

/**
 * Single-writer match engine.
 * - Atomically increments lastSeq per match.
 * - Locks over N before publishing over N's first ball.
 * - Publishes ball immediately; runs commentary, prediction scoring & innings summaries asynchronously.
 * - Loops the demo match forever with incrementing `cycle`, never resetting `seq`.
 */
export class MatchEngine {
  constructor(hub) {
    this.hub = hub;
    this.timer = null;
    this.isBowling = false;
    this.matchId = config.demoMatchId;
  }

  start() {
    if (this.timer || !config.simulatorEnabled) return;
    console.log(
      `[engine] Starting simulator for match "${this.matchId}" every ${config.simulatorIntervalMs}ms`
    );
    this.timer = setInterval(() => {
      this.bowlNextBall(this.matchId).catch((err) => {
        console.error('[engine] Error bowling next ball:', err.message);
      });
    }, config.simulatorIntervalMs);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('[engine] Simulator stopped.');
    }
  }

  async bowlNextBall(matchId = this.matchId) {
    if (this.isBowling) return null;
    this.isBowling = true;

    try {
      const match = await Match.findById(matchId);
      if (!match) {
        throw new Error(`Match "${matchId}" not found`);
      }

      let idx = match.scriptIndex || 0;
      let cycle = match.cycle || 1;
      let target = match.target || null;

      // Wrap around cleanly to the next cycle (seq NEVER resets)
      if (idx >= DEMO_SCRIPT.length) {
        idx = 0;
        cycle += 1;
        target = null;
        // Prune very old cycles to keep MongoDB tidy (keep last 3 cycles)
        if (cycle > 3) {
          Ball.deleteMany({ matchId, cycle: { $lte: cycle - 3 } }).catch(() => {});
        }
      }

      const template = DEMO_SCRIPT[idx];
      const nextTemplate = DEMO_SCRIPT[idx + 1] || null;
      const isLastBallOfOver =
        !nextTemplate ||
        nextTemplate.innings !== template.innings ||
        nextTemplate.over !== template.over;
      const isLastBallOfInnings = !nextTemplate || nextTemplate.innings !== template.innings;

      const team1 = match.teams?.[0]?.name || 'Punjab Panthers';
      const team2 = match.teams?.[1]?.name || 'Mumbai Mavericks';
      const battingTeam = template.innings === 1 ? team1 : team2;
      const bowlingTeam = template.innings === 1 ? team2 : team1;

      // Lock the over being bowled before publishing its first delivery:
      // openOver is always the NEXT over in the current innings (or 1 of next innings).
      let openOver = template.over + 1;
      if (isLastBallOfInnings) {
        openOver = template.innings === 1 ? 1 : 1;
      }

      // Atomically increment lastSeq
      const updatedMatch = await Match.findOneAndUpdate(
        { _id: matchId },
        {
          $inc: { lastSeq: 1 },
          $set: {
            cycle,
            innings: template.innings,
            scriptIndex: idx + 1,
            currentOver: template.over,
            openOver,
            target,
            battingTeam,
            bowlingTeam,
            status: 'live',
          },
        },
        { new: true }
      );

      const seq = updatedMatch.lastSeq;
      const label = getBallLabel(template);

      const ballDoc = await Ball.create({
        matchId,
        cycle,
        seq,
        innings: template.innings,
        over: template.over,
        ball: template.ball,
        isLegal: template.isLegal,
        batter: template.batter,
        nonStriker: template.nonStriker || '',
        bowler: template.bowler,
        runsBat: template.runsBat,
        extraType: template.extraType || null,
        extraRuns: template.extraRuns || 0,
        wicket: template.wicket || null,
        label,
        commentary: '',
      });

      // Compute scorecard snapshot for this cycle
      const cycleBalls = await Ball.find({ matchId, cycle }).sort({ seq: 1 }).lean();
      if (isLastBallOfInnings && template.innings === 1) {
        const inn1 = computeInningsScorecard(cycleBalls.filter((b) => b.innings === 1));
        target = inn1.runs + 1;
        await Match.updateOne({ _id: matchId }, { $set: { target } });
        updatedMatch.target = target;
      }

      const scorecard = getFullScorecard(cycleBalls, updatedMatch);
      const ballPayload = {
        _id: ballDoc._id.toString(),
        matchId,
        cycle,
        seq,
        innings: ballDoc.innings,
        over: ballDoc.over,
        ball: ballDoc.ball,
        isLegal: ballDoc.isLegal,
        batter: ballDoc.batter,
        nonStriker: ballDoc.nonStriker,
        bowler: ballDoc.bowler,
        runsBat: ballDoc.runsBat,
        extraType: ballDoc.extraType,
        extraRuns: ballDoc.extraRuns,
        wicket: ballDoc.wicket,
        label,
        commentary: '',
        createdAt: ballDoc.createdAt,
      };

      // Step 3: publish ball immediately (never blocked by AI)
      this.hub.publish(matchId, {
        type: 'ball',
        seq,
        matchId,
        cycle,
        ball: ballPayload,
        scorecard,
        openOver: updatedMatch.openOver,
        innings: updatedMatch.innings,
        overComplete: isLastBallOfOver,
        inningsComplete: isLastBallOfInnings,
        oversPerInnings: OVERS_PER_INNINGS,
      });

      // Step 4: background commentary (separate WS message with same seq)
      this.runCommentaryAsync(matchId, ballDoc, scorecard).catch((err) => {
        console.warn('[engine] Commentary task error:', err.message);
      });

      // Step 5: end-of-over prediction scoring + leaderboard broadcast
      if (isLastBallOfOver) {
        this.runEndOfOverTasks(matchId, cycle, template.innings, template.over, updatedMatch.openOver).catch(
          (err) => console.warn('[engine] End-of-over task error:', err.message)
        );
      }

      // Bonus/G2: AI innings summary with 3 highlights
      if (isLastBallOfInnings) {
        this.runInningsSummaryAsync(matchId, cycle, template.innings, battingTeam, cycleBalls).catch(
          (err) => console.warn('[engine] Innings summary task error:', err.message)
        );
      }

      return { ball: ballPayload, scorecard, match: updatedMatch };
    } finally {
      this.isBowling = false;
    }
  }

  async runCommentaryAsync(matchId, ballDoc, scorecard) {
    const commentary = await generateBallCommentary(ballDoc, scorecard);
    if (!commentary) return;

    await Ball.updateOne({ _id: ballDoc._id }, { $set: { commentary } });

    this.hub.publish(matchId, {
      type: 'commentary',
      matchId,
      seq: ballDoc.seq,
      commentary,
    });
  }

  async runEndOfOverTasks(matchId, cycle, innings, over, nextOpenOver) {
    const scored = await scorePredictionsForOver({ matchId, cycle, innings, over });
    const leaderboard = await getLeaderboard(matchId);
    const splits = await getPredictionSplits({ matchId, cycle, innings, over: nextOpenOver });

    this.hub.publish(matchId, {
      type: 'leaderboard',
      matchId,
      scoredOver: { innings, over, ...scored },
      leaderboard,
      openOver: nextOpenOver,
      splits,
    });
  }

  async runInningsSummaryAsync(matchId, cycle, innings, team, cycleBalls) {
    const innBalls = cycleBalls.filter((b) => b.innings === innings);
    const summaryDoc = await generateInningsSummary({
      matchId,
      cycle,
      innings,
      team,
      balls: innBalls,
    });
    if (!summaryDoc) return;

    this.hub.publish(matchId, {
      type: 'innings_summary',
      matchId,
      summary: summaryDoc,
    });
  }
}
