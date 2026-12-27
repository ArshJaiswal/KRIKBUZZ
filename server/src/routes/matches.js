import { Router } from 'express';
import { Match } from '../models/Match.js';
import { Ball } from '../models/Ball.js';
import { InningsSummary } from '../models/InningsSummary.js';
import { getFullScorecard } from '../engine/scorecard.js';
import { getPredictionSplits } from '../services/predictions.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/matches
router.get('/', async (_req, res, next) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 }).lean();
    const enriched = await Promise.all(
      matches.map(async (m) => {
        const cycleBalls = await Ball.find({ matchId: m._id, cycle: m.cycle })
          .sort({ seq: 1 })
          .lean();
        const scorecard = getFullScorecard(cycleBalls, m);
        return {
          id: m._id,
          _id: m._id,
          title: m.title,
          venue: m.venue,
          format: m.format,
          status: m.status,
          teams: m.teams,
          cycle: m.cycle,
          innings: m.innings,
          lastSeq: m.lastSeq,
          openOver: m.openOver,
          result: m.result || null,
          scorecard: {
            battingTeam: scorecard.battingTeam,
            runs: scorecard.runs,
            wickets: scorecard.wickets,
            overs: scorecard.overs,
            runRate: scorecard.runRate,
          },
        };
      })
    );
    res.json({ matches: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/matches/:id
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const cycleBalls = await Ball.find({ matchId: match._id, cycle: match.cycle })
      .sort({ seq: 1 })
      .lean();
    const scorecard = getFullScorecard(cycleBalls, match);
    const splits = await getPredictionSplits({
      matchId: match._id,
      cycle: match.cycle,
      innings: match.innings,
      over: match.openOver,
    });
    const summaries = await InningsSummary.find({
      matchId: match._id,
      cycle: match.cycle,
    })
      .sort({ innings: 1 })
      .lean();

    res.json({
      match: {
        id: match._id,
        ...match,
      },
      scorecard,
      recentBalls: cycleBalls.slice(-30).reverse(),
      splits,
      summaries,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/matches/:id/balls?since=<seq>
router.get('/:id/balls', async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findById(matchId).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const sinceRaw = req.query.since;
    const since = sinceRaw !== undefined && sinceRaw !== '' && Number.isFinite(Number(sinceRaw))
      ? Math.max(0, Math.floor(Number(sinceRaw)))
      : 0;

    const balls = await Ball.find({
      matchId,
      seq: { $gt: since },
    })
      .sort({ seq: 1 })
      .limit(500)
      .lean();

    res.json({ balls });
  } catch (err) {
    next(err);
  }
});

// GET /api/matches/:id/summary
router.get('/:id/summary', async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    const summaries = await InningsSummary.find({
      matchId: match._id,
      cycle: match.cycle,
    })
      .sort({ innings: 1 })
      .lean();
    res.json({ summaries });
  } catch (err) {
    next(err);
  }
});

export default router;
